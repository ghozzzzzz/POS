import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from './transaction.entity';
import { TransactionItem } from './transaction-item.entity';
import { Module } from '@nestjs/common/decorators/modules/module.decorator';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { Product } from 'src/products/product.entity';
import { User } from 'src/users/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Transaction, TransactionItem, Product, User]),
  ],
  providers: [TransactionsService],
  controllers: [TransactionsController],
})
export class TransactionsModule {}
