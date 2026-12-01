import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from './payment.entity';
import {
  Transaction,
  TransactionStatus,
} from '../transactions/transaction.entity';
import { PaymentStatus } from './enums/payment-status.enum';
import { PaymentMethod } from './enums/payment-method.enum';
import { MidtransService } from './midtrans.service';
import * as crypto from 'crypto';
import { PaymentWebhookLog } from './entities/payment-webhook-log.entity';
import { JwtPayload } from 'src/auth/interfaces/jwt-payload.interface';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private paymentRepo: Repository<Payment>,

    @InjectRepository(Transaction)
    private transactionRepo: Repository<Transaction>,

    private midtransService: MidtransService,
    @InjectRepository(PaymentWebhookLog)
    private webhookLogRepo: Repository<PaymentWebhookLog>,
  ) {}

  async createPayment(transactionId: number, method: PaymentMethod) {
    const transaction = await this.transactionRepo.findOne({
      where: { id: transactionId },
      relations: ['payments'],
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (transaction.total <= 0) {
      throw new BadRequestException('Transaction total is invalid');
    }
    if (transaction.status === TransactionStatus.COMPLETED) {
      throw new BadRequestException('Transaction already completed');
    }
    const existingPending = transaction.payments.find(
      (p) => p.status === PaymentStatus.PENDING,
    );

    if (existingPending) {
      throw new BadRequestException(
        'There is already a pending payment for this transaction',
      );
    }

    const payment = this.paymentRepo.create({
      transactionId,
      method,
      amount: transaction.total,
      status: PaymentStatus.PENDING,
    });

    // 🔥 Kalau CASH → langsung paid
    if (method === PaymentMethod.CASH) {
      payment.status = PaymentStatus.SUCCESS;
      payment.paidAt = new Date();

      // Update transaction juga
      transaction.status = TransactionStatus.COMPLETED;
      await this.transactionRepo.save(transaction);
    }

    if (method === PaymentMethod.MIDTRANS) {
      const orderId = `TRX-${transaction.id}-${Date.now()}`;

      const snapResponse = await this.midtransService.createTransaction({
        transaction_details: {
          order_id: orderId,
          gross_amount: Number(transaction.total),
        },
        credit_card: { secure: true },
      });

      payment.externalId = orderId;

      const savedPayment = await this.paymentRepo.save(payment);

      return {
        ...savedPayment,
        snapToken: snapResponse.token,
        redirectUrl: snapResponse.redirect_url,
      };
    }
    return this.paymentRepo.save(payment);
  }

  private verifySignature(notification: any): boolean {
    const { order_id, status_code, gross_amount, signature_key } = notification;

    const serverKey = process.env.MIDTRANS_SERVER_KEY;

    const hash = crypto
      .createHash('sha512')
      .update(order_id + status_code + gross_amount + serverKey)
      .digest('hex');

    return hash === signature_key;
  }

  async findAllPayments(user: JwtPayload) {
    const relations = ['transaction', 'transaction.user'];

    // Kalau admin → lihat semua
    if (user.role === 'admin') {
      return this.paymentRepo.find({
        relations,
        order: { createdAt: 'DESC' },
      });
    }

    // Kalau kasir → hanya miliknya
    return this.paymentRepo.find({
      where: {
        transaction: {
          user: { id: user.sub },
        },
      },
      relations,
      order: { createdAt: 'DESC' },
    });
  }

  async findOnePayment(id: number) {
    const payment = await this.paymentRepo.findOne({
      where: { id },
      relations: ['transaction'],
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  async handleMidtransNotification(notification: any) {
    const log = this.webhookLogRepo.create({
      orderId: notification?.order_id ?? null,
      payload: notification,
      validSignature: false,
      processed: false,
    });

    await this.webhookLogRepo.save(log);

    try {
      if (!notification) {
        throw new BadRequestException('No notification payload');
      }

      const isValid = this.verifySignature(notification);

      log.validSignature = isValid;
      await this.webhookLogRepo.save(log);

      if (!isValid) {
        throw new BadRequestException('Invalid signature');
      }

      const { order_id, transaction_status, fraud_status } = notification;

      const payment = await this.paymentRepo.findOne({
        where: { externalId: order_id },
        relations: ['transaction'],
      });

      if (!payment) {
        throw new NotFoundException('Payment not found');
      }

      if (payment.status === PaymentStatus.SUCCESS) {
        log.processed = true;
        await this.webhookLogRepo.save(log);
        return payment;
      }

      // ===== STATUS MAPPING =====

      if (
        (transaction_status === 'capture' && fraud_status === 'accept') ||
        transaction_status === 'settlement'
      ) {
        payment.status = PaymentStatus.SUCCESS;
        payment.paidAt = new Date();
        payment.transaction.status = TransactionStatus.COMPLETED;
      } else if (
        transaction_status === 'pending' ||
        (transaction_status === 'capture' && fraud_status === 'challenge')
      ) {
        payment.status = PaymentStatus.PENDING;
        payment.transaction.status = TransactionStatus.PENDING;
      } else if (transaction_status === 'expire') {
        payment.status = PaymentStatus.EXPIRED;
        payment.transaction.status = TransactionStatus.CANCELLED;
      } else if (
        transaction_status === 'cancel' ||
        transaction_status === 'deny'
      ) {
        payment.status = PaymentStatus.FAILED;
        payment.transaction.status = TransactionStatus.CANCELLED;
      }

      await this.transactionRepo.save(payment.transaction);
      await this.paymentRepo.save(payment);

      log.processed = true;
      await this.webhookLogRepo.save(log);

      return payment;
    } catch (error) {
      log.errorMessage = error.message;
      await this.webhookLogRepo.save(log);
      throw error;
    }
  }
}
