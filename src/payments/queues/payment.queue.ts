import { IRabbitMQConfig } from '../interface/queue/payment-queue.interface';

export const PaymentQueue: IRabbitMQConfig = {
  queue: 'payments_queue',
  durable: true,
  prefetch: 10,

  exchange: {
    name: 'payments_exchange',
    type: 'direct',
    durable: true,
    routingKey: 'payments.created',
  },

  deadLetter: {
    enabled: true,
    queue: 'payments_dlq',
    exchange: 'payments_dlq_exchange',
    routingKey: 'payments.dlq',
  },

  retry: {
    enabled: true,
    maxRetries: 5,
    delay: 10000,
  },
};
