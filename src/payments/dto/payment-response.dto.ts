import { ApiProperty } from '@nestjs/swagger';

export class PaymentResponseDto {
  @ApiProperty({ example: 'string' })
  paymentId: string;

  @ApiProperty({ example: 'pending' })
  status: string;
}
