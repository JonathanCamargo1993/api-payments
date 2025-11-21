import { CreatePaymentDto } from 'src/payments/dto/create-payment.dto';
import { PaymentStatus } from 'src/payments/entities/payment.entity';

export interface IPaymentRepository {
  create(dto: CreatePaymentDto): Promise<{ paymentId: string; status: string }>;
  findById(id: string): Promise<{ id: string; status: string } | null>;
  update(id: string, status: PaymentStatus, txtId: string);
}
