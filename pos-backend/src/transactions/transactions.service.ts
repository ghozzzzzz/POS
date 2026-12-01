import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Transaction, TransactionStatus } from './transaction.entity';
import { TransactionItem } from './transaction-item.entity';
import { Product } from 'src/products/product.entity';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { User } from 'src/users/user.entity';
import { JwtPayload } from 'src/auth/interfaces/jwt-payload.interface';

@Injectable()
export class TransactionsService {
  constructor(
    private dataSource: DataSource,

    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,

    @InjectRepository(TransactionItem)
    private transactionItemRepository: Repository<TransactionItem>,

    @InjectRepository(Product)
    private productRepository: Repository<Product>,

    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(dto: CreateTransactionDto, userId: number) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    let total = 0;
    const items: TransactionItem[] = [];

    for (const item of dto.items) {
      const product = await this.productRepository.findOne({
        where: { id: item.product_id },
      });

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      if (product.stock < item.quantity) {
        throw new BadRequestException('Stock not enough');
      }

      product.stock -= item.quantity;
      await this.productRepository.save(product);

      const transactionItem = this.transactionItemRepository.create({
        product,
        quantity: item.quantity,
        price: product.price,
      });

      total += product.price * item.quantity;
      items.push(transactionItem);
    }

    const transaction = this.transactionRepository.create({
      total,
      items,
      user,
    });

    return this.transactionRepository.save(transaction);
  }
  async cancelTransaction(id: number) {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const transaction = await queryRunner.manager.findOne(Transaction, {
        where: { id },
        relations: ['items', 'items.product'],
      });

      if (!transaction) {
        throw new NotFoundException('Transaction not found');
      }

      if (transaction.status === TransactionStatus.CANCELLED) {
        throw new BadRequestException('Transaction already cancelled');
      }

      // Rollback stock
      for (const item of transaction.items) {
        const product = item.product;
        product.stock += item.quantity;

        await queryRunner.manager.save(product);
      }

      transaction.status = TransactionStatus.CANCELLED;

      await queryRunner.manager.save(transaction);

      await queryRunner.commitTransaction();

      return transaction;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
  async findAll(user: JwtPayload) {
    const relations = [
      'user',
      'items',
      'items.product',
      'items.product.category',
    ];

    // Kalau admin → lihat semua
    if (user.role === 'admin') {
      return this.transactionRepository.find({
        relations,
        order: { created_at: 'DESC' },
      });
    }

    // Kalau kasir → hanya miliknya
    return this.transactionRepository.find({
      where: {
        user: { id: user.sub },
      },
      relations,
      order: { created_at: 'DESC' },
    });
  }
  async findOne(id: number, user: JwtPayload) {
    const relations = [
      'user',
      'items',
      'items.product',
      'items.product.category',
    ];

    const transaction = await this.transactionRepository.findOne({
      where: { id },
      relations,
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    // Kalau bukan admin dan bukan pemilik → tolak
    if (user.role !== 'admin' && transaction.user.id !== user.sub) {
      throw new ForbiddenException(
        'You are not allowed to access this transaction',
      );
    }

    return transaction;
  }

  async getReport() {
    const totalTransactions = await this.transactionRepository.count();

    const totalSuccess = await this.transactionRepository.count({
      where: { status: TransactionStatus.COMPLETED },
    });

    const totalPending = await this.transactionRepository.count({
      where: { status: TransactionStatus.PENDING },
    });

    const totalCancelled = await this.transactionRepository.count({
      where: { status: TransactionStatus.CANCELLED },
    });

    const revenue = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('SUM(transaction.total)', 'total')
      .where('transaction.status = :status', {
        status: TransactionStatus.COMPLETED,
      })
      .getRawOne();

    return {
      totalTransactions,
      totalSuccess,
      totalPending,
      totalCancelled,
      totalRevenue: Number(revenue.total) || 0,
    };
  }
}
