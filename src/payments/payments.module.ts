import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentRepository, PrismaPaymentRepository } from './payment.repository';
import { RabbitMQSetupService } from '../rabbitmq/rabbitmq-setup.service';
import { PaymentQueue } from './queues/payment.queue';
import { IntegrationsModule } from '../integrations/integrations.module';

@Module({
  imports: [
    IntegrationsModule,
    ClientsModule.register([
      {
        name: 'RABBITMQ_CLIENT',
        transport: Transport.RMQ,
        options: {
          urls: [process.env.RABBITMQ_URL],
          queue: PaymentQueue.queue,
          queueOptions: {
            durable: PaymentQueue.durable,
            ...(PaymentQueue.deadLetter?.enabled && {
              arguments: {
                'x-dead-letter-exchange': PaymentQueue.deadLetter.exchange,
                'x-dead-letter-routing-key': PaymentQueue.deadLetter.routingKey,
              },
            }),
          },
        },
      },
    ]),
  ],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    PrismaService,
    RabbitMQSetupService,
    { provide: PaymentRepository, useClass: PrismaPaymentRepository },
    PrismaPaymentRepository,
  ],
})
export class PaymentsModule {}
