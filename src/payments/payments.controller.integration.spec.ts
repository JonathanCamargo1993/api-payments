import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe, Logger, LoggerService } from '@nestjs/common';
import * as request from 'supertest';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Currency } from './entities/payment.entity';

class SilentLogger implements LoggerService {
  log() {}
  error() {}
  warn() {}
  debug() {}
  verbose() {}
}

describe('PaymentsController (Integration)', () => {
  let app: INestApplication;
  let paymentsService: PaymentsService;

  const mockPaymentsService = {
    create: jest.fn(),
    findById: jest.fn(),
    processPayment: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [
        {
          provide: PaymentsService,
          useValue: mockPaymentsService,
        },
      ],
    })
      .setLogger(new SilentLogger())
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    paymentsService = moduleFixture.get<PaymentsService>(PaymentsService);
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /payments', () => {
    it('should create a payment successfully', async () => {
      const createPaymentDto: CreatePaymentDto = {
        amount: 100.5,
        currency: Currency.BRL,
        method: 'credit_card',
        product_id: 'a8098c1a-f86e-11da-bd1a-00112444be1e',
      };

      const mockResponse = {
        paymentId: '550e8400-e29b-41d4-a716-446655440000',
        status: 'pending',
      };

      mockPaymentsService.create.mockResolvedValue(mockResponse);

      const response = await request(app.getHttpServer())
        .post('/payments')
        .send(createPaymentDto)
        .expect(201);

      expect(response.body).toEqual(mockResponse);
      expect(paymentsService.create).toHaveBeenCalledWith(createPaymentDto);
    });

    it('should return 400 when validation fails - missing required fields', async () => {
      const invalidDto = {
        amount: 100.5,
        // missing currency, method, product_id
      };

      await request(app.getHttpServer()).post('/payments').send(invalidDto).expect(400);
    });

    it('should return 400 when amount is invalid', async () => {
      const invalidDto = {
        amount: -10,
        currency: Currency.BRL,
        method: 'credit_card',
        product_id: 'a8098c1a-f86e-11da-bd1a-00112444be1e',
      };

      await request(app.getHttpServer()).post('/payments').send(invalidDto).expect(400);
    });

    it('should return 400 when currency is invalid', async () => {
      const invalidDto = {
        amount: 100.5,
        currency: 'INVALID',
        method: 'credit_card',
        product_id: 'a8098c1a-f86e-11da-bd1a-00112444be1e',
      };

      await request(app.getHttpServer()).post('/payments').send(invalidDto).expect(400);
    });
  });

  describe('GET /payments/:paymentId', () => {
    it('should return a payment by id', async () => {
      const paymentId = '550e8400-e29b-41d4-a716-446655440000';
      const mockPayment = {
        paymentId,
        status: 'pending',
      };

      mockPaymentsService.findById.mockResolvedValue(mockPayment);

      const response = await request(app.getHttpServer()).get(`/payments/${paymentId}`).expect(200);

      expect(response.body).toEqual(mockPayment);
      expect(paymentsService.findById).toHaveBeenCalledWith(paymentId);
    });

    it('should return 204 when payment is not found', async () => {
      const paymentId = 'non-existent-id';

      mockPaymentsService.findById.mockResolvedValue(null);

      await request(app.getHttpServer()).get(`/payments/${paymentId}`).expect(204);

      expect(paymentsService.findById).toHaveBeenCalledWith(paymentId);
    });

    it('should handle service errors', async () => {
      const paymentId = '550e8400-e29b-41d4-a716-446655440000';

      mockPaymentsService.findById.mockRejectedValue(new Error('Database error'));

      await request(app.getHttpServer()).get(`/payments/${paymentId}`).expect(500);
    });
  });

  describe('RabbitMQ Event Handling', () => {
    it('should process payment event successfully', async () => {
      const mockData = {
        paymentId: '550e8400-e29b-41d4-a716-446655440000',
      };

      mockPaymentsService.processPayment.mockResolvedValue({
        id: mockData.paymentId,
        status: 'processed',
      });

      const mockContext = {
        getChannelRef: jest.fn().mockReturnValue({
          ack: jest.fn(),
          nack: jest.fn(),
        }),
        getMessage: jest.fn().mockReturnValue({
          properties: {
            headers: {},
          },
        }),
      };

      const controller = new PaymentsController(paymentsService);
      await controller.handlePaymentCreated(mockData, mockContext as any);

      expect(paymentsService.processPayment).toHaveBeenCalledWith(mockData.paymentId);
      expect(mockContext.getChannelRef().ack).toHaveBeenCalled();
    });

    it('should handle payment processing errors and requeue', async () => {
      const mockData = {
        paymentId: '550e8400-e29b-41d4-a716-446655440000',
      };

      mockPaymentsService.processPayment.mockRejectedValue(new Error('Processing error'));

      const mockChannel = {
        ack: jest.fn(),
        nack: jest.fn(),
      };

      const mockMessage = {
        properties: {
          headers: {
            'x-retry-count': 0,
          },
        },
      };

      const mockContext = {
        getChannelRef: jest.fn().mockReturnValue(mockChannel),
        getMessage: jest.fn().mockReturnValue(mockMessage),
      };

      const controller = new PaymentsController(paymentsService);
      await controller.handlePaymentCreated(mockData, mockContext as any);

      expect(paymentsService.processPayment).toHaveBeenCalledWith(mockData.paymentId);
      expect(mockChannel.nack).toHaveBeenCalledWith(mockMessage, false, true);
    });

    it('should send to DLQ when max retries exceeded', async () => {
      const mockData = {
        paymentId: '550e8400-e29b-41d4-a716-446655440000',
      };

      mockPaymentsService.processPayment.mockRejectedValue(new Error('Processing error'));

      const mockChannel = {
        ack: jest.fn(),
        nack: jest.fn(),
      };

      const mockMessage = {
        properties: {
          headers: {
            'x-retry-count': 5,
          },
        },
      };

      const mockContext = {
        getChannelRef: jest.fn().mockReturnValue(mockChannel),
        getMessage: jest.fn().mockReturnValue(mockMessage),
      };

      const controller = new PaymentsController(paymentsService);
      await controller.handlePaymentCreated(mockData, mockContext as any);

      expect(paymentsService.processPayment).toHaveBeenCalledWith(mockData.paymentId);
      expect(mockChannel.nack).toHaveBeenCalledWith(mockMessage, false, false);
    });
  });
});
