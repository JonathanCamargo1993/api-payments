import { PaymentInitiationDto } from '../dto/payment-initiation.dto';

export interface IIntegrationsService {
  paymentInitiation(dto: PaymentInitiationDto): Promise<{ tx_id: string; status: string }>;
}
