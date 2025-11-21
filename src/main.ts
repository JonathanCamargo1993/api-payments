import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { PaymentQueue } from './payments/queues/payment.queue';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter());
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('Payments API')
    .setDescription('Payments endpoints')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  // Connect RabbitMQ microservice with full config from PaymentQueue
  const rabbitUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';

  app.connectMicroservice({
    transport: Transport.RMQ,
    options: {
      urls: [rabbitUrl],
      queue: PaymentQueue.queue,
      noAck: false,
      prefetchCount: PaymentQueue.prefetch || 10,
      queueOptions: {
        durable: PaymentQueue.durable ?? true,
        ...(PaymentQueue.deadLetter?.enabled && {
          deadLetterExchange: PaymentQueue.deadLetter.exchange,
          deadLetterRoutingKey: PaymentQueue.deadLetter.routingKey,
        }),
      },
    },
  });

  await app.startAllMicroservices();

  await app.listen(3000, '0.0.0.0');
  const url = await app.getUrl();
  const swaggerUrl = `${url}/docs`;

  console.log(`📚 Swagger UI: ${swaggerUrl}`);
  console.log(`▶️  Listening on ${url}`);
}

bootstrap();
