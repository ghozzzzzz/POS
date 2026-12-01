import { Controller, Post, Body, Get, Param, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentMethod } from './enums/payment-method.enum';
import { Public } from 'src/auth/decorators/public.decorator';
import type { JwtPayload } from 'src/auth/interfaces/jwt-payload.interface';
import { GetUser } from 'src/auth/decorators/get-user.decorator';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  findAll(@GetUser() user: JwtPayload) {
    return this.paymentsService.findAllPayments(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.paymentsService.findOnePayment(+id);
  }
  @Post()
  create(
    @Body('transactionId') transactionId: number,
    @Body('method') method: PaymentMethod,
  ) {
    return this.paymentsService.createPayment(transactionId, method);
  }
  @Public()
  @Post('midtrans/webhook')
  async handleMidtransWebhook(@Body() body: any) {
    return this.paymentsService.handleMidtransNotification(body);
  }
}
