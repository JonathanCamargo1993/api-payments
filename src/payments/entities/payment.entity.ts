import { Decimal } from '@prisma/client/runtime/library';

export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSED = 'processed',
  ERROR = 'error',
}

export enum Currency {
  BRL = 'BRL',
  USD = 'USD',
  EUR = 'EUR',
}

export class Payment {
  id: string;
  amount: Decimal;
  currency: Currency;
  method: string;
  productId: string;
  txtId?: string;
  status: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}
