import { CreatePaymentDto } from 'src/payments/dto/create-payment.dto';
import { PaymentStatus } from 'src/payments/entities/payment.entity';

export interface IPaymentsService {
  create(dto: CreatePaymentDto): Promise<{ paymentId: string; status: string }>;
  findById(id: string): Promise<{ paymentId: string; status: string }>;
  processPayment(id: string, status: PaymentStatus);
}
