import { Currency } from 'src/payments/entities/payment.entity';

export class PaymentInitiationDto {
  money: {
    amount: number;
    currency: Currency;
  };
  payment_method: string;
  product_id: string;
  payment_id: string;
}
