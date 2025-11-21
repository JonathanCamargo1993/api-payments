import { IsNumber, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '../entities/payment.entity';

export class CreatePaymentDto {
  @ApiProperty({ example: 3452.1234 })
  @IsNumber()
  @Min(0)
  @Max(9999999999999999.9999)
  amount: number;

  @ApiProperty({ example: Currency.BRL })
  @IsString()
  @Length(3, 3)
  currency: Currency;

  @ApiProperty({ example: 'PAYPAL' })
  @IsString()
  @MaxLength(30)
  method: string;

  @ApiProperty({ example: 'a8098c1a-f86e-11da-bd1a-00112444be1e' })
  @IsUUID()
  product_id: string;
}
