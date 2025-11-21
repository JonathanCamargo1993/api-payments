import { Test, TestingModule } from '@nestjs/testing';
import { IntegrationsService } from './integrations.service';
import { PaymentInitiationDto } from './dto/payment-initiation.dto';
import { Currency } from '../payments/entities/payment.entity';
import { LoggerService } from '@nestjs/common';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

class SilentLogger implements LoggerService {
  log() {}
  error() {}
  warn() {}
  debug() {}
  verbose() {}
}

describe('IntegrationsService (Integration)', () => {
  let service: IntegrationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [IntegrationsService],
    })
      .setLogger(new SilentLogger())
      .compile();

    service = module.get<IntegrationsService>(IntegrationsService);

    // Set environment variable for tests
    process.env.EXTERNAL_PROVIDER = 'http://localhost:3100';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('paymentInitiation', () => {
    it('should successfully initiate payment with external provider', async () => {
      const paymentData: PaymentInitiationDto = {
        payment_id: '550e8400-e29b-41d4-a716-446655440000',
        money: {
          amount: 100.5,
          currency: Currency.BRL,
        },
        payment_method: 'credit_card',
        product_id: 'a8098c1a-f86e-11da-bd1a-00112444be1e',
      };

      const mockResponse = {
        data: {
          tx_id: 'txn_1234567890',
          status: 'initiated',
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await service.paymentInitiation(paymentData);

      expect(result).toEqual({
        tx_id: 'txn_1234567890',
        status: 'initiated',
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'http://localhost:3100/init-payment',
        paymentData,
      );
      expect(mockedAxios.post).toHaveBeenCalledTimes(1);
    });

    it('should handle payment initiation with different currencies', async () => {
      const paymentDataUSD: PaymentInitiationDto = {
        payment_id: '650e8400-e29b-41d4-a716-446655440001',
        money: {
          amount: 250.75,
          currency: Currency.USD,
        },
        payment_method: 'paypal',
        product_id: 'b9108c2b-f96e-22da-cd2b-00223555cf2f',
      };

      const mockResponse = {
        data: {
          tx_id: 'txn_usd_987654',
          status: 'pending',
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await service.paymentInitiation(paymentDataUSD);

      expect(result).toEqual({
        tx_id: 'txn_usd_987654',
        status: 'pending',
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'http://localhost:3100/init-payment',
        paymentDataUSD,
      );
    });

    it('should handle network errors from external provider', async () => {
      const paymentData: PaymentInitiationDto = {
        payment_id: '750e8400-e29b-41d4-a716-446655440002',
        money: {
          amount: 50.0,
          currency: Currency.EUR,
        },
        payment_method: 'debit_card',
        product_id: 'c0219d3c-g07f-33eb-de3c-11334666dg3g',
      };

      const networkError = new Error('Network Error');
      mockedAxios.post.mockRejectedValue(networkError);

      await expect(service.paymentInitiation(paymentData)).rejects.toThrow('Network Error');

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'http://localhost:3100/init-payment',
        paymentData,
      );
    });

    it('should handle 4xx error responses from external provider', async () => {
      const paymentData: PaymentInitiationDto = {
        payment_id: '850e8400-e29b-41d4-a716-446655440003',
        money: {
          amount: 0,
          currency: Currency.BRL,
        },
        payment_method: 'invalid_method',
        product_id: 'd1320e4d-h18g-44fc-ef4d-22445777eh4h',
      };

      const errorResponse = {
        response: {
          status: 400,
          data: {
            error: 'Invalid payment data',
          },
        },
      };

      mockedAxios.post.mockRejectedValue(errorResponse);

      await expect(service.paymentInitiation(paymentData)).rejects.toMatchObject({
        response: {
          status: 400,
          data: {
            error: 'Invalid payment data',
          },
        },
      });
    });

    it('should handle 5xx error responses from external provider', async () => {
      const paymentData: PaymentInitiationDto = {
        payment_id: '950e8400-e29b-41d4-a716-446655440004',
        money: {
          amount: 999.99,
          currency: Currency.BRL,
        },
        payment_method: 'credit_card',
        product_id: 'e2431f5e-i29h-55gd-fg5e-33556888fi5i',
      };

      const errorResponse = {
        response: {
          status: 503,
          data: {
            error: 'Service Unavailable',
          },
        },
      };

      mockedAxios.post.mockRejectedValue(errorResponse);

      await expect(service.paymentInitiation(paymentData)).rejects.toMatchObject({
        response: {
          status: 503,
        },
      });
    });

    it('should handle timeout errors', async () => {
      const paymentData: PaymentInitiationDto = {
        payment_id: 'a50e8400-e29b-41d4-a716-446655440005',
        money: {
          amount: 150.0,
          currency: Currency.USD,
        },
        payment_method: 'wire_transfer',
        product_id: 'f3542g6f-j30i-66he-gh6f-44667999gj6j',
      };

      const timeoutError = {
        code: 'ECONNABORTED',
        message: 'timeout of 5000ms exceeded',
      };

      mockedAxios.post.mockRejectedValue(timeoutError);

      await expect(service.paymentInitiation(paymentData)).rejects.toMatchObject({
        code: 'ECONNABORTED',
      });
    });

    it('should use correct environment variable for external provider URL', async () => {
      process.env.EXTERNAL_PROVIDER = 'https://api.external-provider.com';

      const paymentData: PaymentInitiationDto = {
        payment_id: 'b50e8400-e29b-41d4-a716-446655440006',
        money: {
          amount: 75.25,
          currency: Currency.BRL,
        },
        payment_method: 'pix',
        product_id: 'g4653h7g-k41j-77if-hi7g-55778000hk7k',
      };

      const mockResponse = {
        data: {
          tx_id: 'txn_custom_url',
          status: 'processed',
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      await service.paymentInitiation(paymentData);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://api.external-provider.com/init-payment',
        paymentData,
      );
    });

    it('should handle large payment amounts', async () => {
      const paymentData: PaymentInitiationDto = {
        payment_id: 'c50e8400-e29b-41d4-a716-446655440007',
        money: {
          amount: 9999999.9999,
          currency: Currency.USD,
        },
        payment_method: 'bank_transfer',
        product_id: 'h5764i8h-l52k-88jg-ij8h-66889111il8l',
      };

      const mockResponse = {
        data: {
          tx_id: 'txn_large_amount',
          status: 'pending_approval',
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await service.paymentInitiation(paymentData);

      expect(result).toEqual({
        tx_id: 'txn_large_amount',
        status: 'pending_approval',
      });
    });
  });
});
