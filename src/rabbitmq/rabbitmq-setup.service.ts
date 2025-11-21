import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as amqp from 'amqplib';
import { PaymentQueue } from '../payments/queues/payment.queue';

@Injectable()
export class RabbitMQSetupService implements OnModuleInit {
  private readonly logger = new Logger(RabbitMQSetupService.name);

  async onModuleInit() {
    await this.setupRabbitMQ();
  }

  async setupRabbitMQ() {
    const config = PaymentQueue;
    const rabbitUrl = process.env.RABBITMQ_URL;

    try {
      this.logger.log('🐰 Iniciando configuração do RabbitMQ...');
      const connection = await amqp.connect(rabbitUrl);
      const channel = await connection.createChannel();

      // 1. Assert main exchange
      if (config.exchange) {
        await channel.assertExchange(config.exchange.name, config.exchange.type, {
          durable: config.exchange.durable ?? true,
        });
        this.logger.log(
          `✅ Exchange criado/verificado: ${config.exchange.name} (${config.exchange.type})`,
        );
      }

      // 2. Assert dead letter exchange and queue (if enabled)
      if (config.deadLetter?.enabled) {
        await channel.assertExchange(config.deadLetter.exchange, 'direct', { durable: true });
        await channel.assertQueue(config.deadLetter.queue, { durable: true });
        await channel.bindQueue(
          config.deadLetter.queue,
          config.deadLetter.exchange,
          config.deadLetter.routingKey || '',
        );
        this.logger.log(
          `✅ DLQ configurada: ${config.deadLetter.queue} -> ${config.deadLetter.exchange}`,
        );
      }

      const queueOptions: any = {
        durable: config.durable ?? true,
      };

      if (config.deadLetter?.enabled) {
        queueOptions.deadLetterExchange = config.deadLetter.exchange;
        queueOptions.deadLetterRoutingKey = config.deadLetter.routingKey;
      }

      await channel.assertQueue(config.queue, queueOptions);
      this.logger.log(`✅ Queue criada/verificada: ${config.queue}`);

      // 4. Bind queue to exchange
      if (config.exchange) {
        await channel.bindQueue(
          config.queue,
          config.exchange.name,
          config.exchange.routingKey || '',
        );
        this.logger.log(
          `✅ Binding criado: ${config.queue} <- ${config.exchange.name} [${config.exchange.routingKey}]`,
        );
      }

      if (config.prefetch) {
        await channel.prefetch(config.prefetch);
        this.logger.log(`✅ Prefetch configurado: ${config.prefetch}`);
      }

      await channel.close();
      await connection.close();

      this.logger.log('🎉 Configuração do RabbitMQ concluída com sucesso!');
    } catch (error) {
      this.logger.error('❌ Erro ao configurar RabbitMQ:', error);
      throw error;
    }
  }
}
