import { Injectable } from '@nestjs/common';
import { PaymentInitiationDto } from './dto/payment-initiation.dto';
import axios from 'axios';
import { IIntegrationsService } from './interface/integration.interface';

@Injectable()
export class IntegrationsService implements IIntegrationsService {
  async paymentInitiation(data: PaymentInitiationDto): Promise<{ tx_id: string; status: string }> {
    const response = await axios.post(process.env.EXTERNAL_PROVIDER + '/init-payment', data);
    return {
      tx_id: response.data.tx_id,
      status: response.data.status,
    };
  }
}
