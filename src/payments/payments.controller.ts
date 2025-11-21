import {
  Body,
  Controller,
  Post,
  Get,
  Param,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags, ApiParam } from '@nestjs/swagger';
import { EventPattern, Payload, Ctx, RmqContext } from '@nestjs/microservices';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentResponseDto } from './dto/payment-response.dto';
import { PaymentQueue } from './queues/payment.queue';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  // @UseGuards(JwtAuthGuard)
  // @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a payment' })
  @ApiResponse({ status: 201, type: PaymentResponseDto })
  async create(@Body() dto: CreatePaymentDto) {
    return this.paymentsService.create(dto);
  }

  @Get(':paymentId')
  // @UseGuards(JwtAuthGuard)
  // @ApiBearerAuth()
  @ApiOperation({ summary: 'Get payment by id' })
  @ApiParam({ name: 'paymentId', required: true })
  @ApiResponse({ status: 200, type: PaymentResponseDto })
  @ApiResponse({ status: 204, description: 'No content' })
  async findById(@Param('paymentId') paymentId: string) {
    const payment = await this.paymentsService.findById(paymentId);

    if (!payment) {
      throw new HttpException(null, HttpStatus.NO_CONTENT);
    }

    return payment;
  }

  @EventPattern(PaymentQueue.exchange.routingKey)
  async handlePaymentCreated(@Payload() data: any, @Ctx() context: RmqContext) {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    const retryCount = this.getRetryCount(originalMsg);

    try {
      await this.paymentsService.processPayment(data.paymentId);
      channel.ack(originalMsg);
    } catch (error) {
      this.logger.error(`Error processing payment event: ${error.message}`, error.stack);

      if (PaymentQueue.retry?.enabled && retryCount < PaymentQueue.retry.maxRetries) {
        this.logger.warn(
          `Retrying message (attempt ${retryCount + 1}/${PaymentQueue.retry.maxRetries})`,
        );
        channel.nack(originalMsg, false, true);
      } else {
        // Max retries exceeded or retry not enabled, send to DLQ
        this.logger.error('Max retries exceeded, message will be sent to DLQ');
        channel.nack(originalMsg, false, false);
      }
    }
  }

  private getRetryCount(message: any): number {
    const headers = message.properties.headers || {};
    return headers['x-retry-count'] || 0;
  }
}
