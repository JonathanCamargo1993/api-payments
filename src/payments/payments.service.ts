import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentRepository } from './payment.repository';
import { PaymentQueue } from './queues/payment.queue';
import { PaymentStatus } from './entities/payment.entity';
import { IPaymentsService } from './interface/service/payment-service.interface';
import { IntegrationsService } from '../integrations/integrations.service';
import { PaymentInitiationDto } from 'src/integrations/dto/payment-initiation.dto';

@Injectable()
export class PaymentsService implements IPaymentsService {
  constructor(
    private readonly repository: PaymentRepository,
    @Inject('RABBITMQ_CLIENT') private readonly rabbitClient: ClientProxy,
    private readonly integrationsService: IntegrationsService,
  ) {}

  async create(dto: CreatePaymentDto) {
    const payment = await this.repository.create(dto);
    this.rabbitClient.emit(PaymentQueue.exchange.routingKey, payment);
    return payment;
  }

  async findById(id: string) {
    const result = await this.repository.findById(id);
    return {
      paymentId: result.id,
      status: result.status,
    };
  }

  async processPayment(id: string) {
    const payment = await this.repository.findById(id);

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status === PaymentStatus.PROCESSED) {
      return;
    }

    if (payment) {
      const payload: PaymentInitiationDto = {
        money: {
          amount: Number(payment.amount),
          currency: payment.currency,
        },
        payment_method: payment.method,
        product_id: payment.productId,
        payment_id: payment.id,
      };

      const result = await this.integrationsService.paymentInitiation(payload);

      if (result.status === PaymentStatus.PROCESSED) {
        await this.repository.update(id, PaymentStatus.PROCESSED, result.tx_id);
      } else {
        await this.repository.update(id, PaymentStatus.ERROR);
      }
    }

    return null;
  }
}
