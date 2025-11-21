import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { IPaymentRepository } from 'src/payments/interface/repository/payment-repository.interface';
import { Payment, PaymentStatus } from './entities/payment.entity';

export abstract class PaymentRepository implements IPaymentRepository {
  abstract create(dto: CreatePaymentDto): Promise<{ paymentId: string; status: string }>;
  abstract update(id: string, status: PaymentStatus, txtId?: string);
  abstract findById(id: string): Promise<Payment | null>;
}

@Injectable()
export class PrismaPaymentRepository extends PaymentRepository implements IPaymentRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(dto: CreatePaymentDto) {
    const amount = typeof dto.amount === 'number' ? dto.amount.toFixed(4) : String(dto.amount);

    const payment = await this.prisma.payments.create({
      data: {
        amount,
        currency: dto.currency,
        method: dto.method,
        productId: dto.product_id,
      },
    });

    return {
      paymentId: payment.id,
      status: String(payment.status),
    };
  }

  async update(id: string, status: PaymentStatus, txtId?: string) {
    return await this.prisma.payments.update({
      where: { id },
      data: { status, txtId },
    });
  }

  async findById(id: string) {
    const payment = await this.prisma.payments.findUnique({
      where: { id },
    });

    if (!payment) return null;

    return payment as Payment;
  }
}
