import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './payment.entity';
import { PaymentsService } from './payments.service';
import { Transaction } from '../transactions/transaction.entity';
import { PaymentsController } from './payments.controller';
import { MidtransService } from './midtrans.service';
import { PaymentWebhookLog } from './entities/payment-webhook-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, Transaction, PaymentWebhookLog]),
  ],
  providers: [PaymentsService, MidtransService],
  exports: [PaymentsService],
  controllers: [PaymentsController],
})
export class PaymentsModule {}
