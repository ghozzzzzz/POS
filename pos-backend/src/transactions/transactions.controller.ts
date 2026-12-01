import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import type { JwtPayload } from 'src/auth/interfaces/jwt-payload.interface';
import { GetUser } from 'src/auth/decorators/get-user.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';

@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  create(@Body() dto: CreateTransactionDto, @Req() req) {
    return this.transactionsService.create(dto, req.user.sub);
  }
  @Get()
  findAll(@GetUser() user: JwtPayload) {
    return this.transactionsService.findAll(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.transactionsService.findOne(+id, req.user);
  }

  @Get('report/summary')
  @Roles('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  getReport() {
    return this.transactionsService.getReport();
  }
  @Patch(':id/cancel')
  @Roles('admin')
  cancel(@Param('id') id: string) {
    return this.transactionsService.cancelTransaction(+id);
  }
}
