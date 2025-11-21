import { Module } from '@nestjs/common';
import { PaymentsModule } from './payments/payments.module';
import { PrismaService } from './prisma/prisma.service';
import { AuthModule } from './auth/auth.module';
import { IntegrationsModule } from './integrations/integrations.module';

@Module({
  imports: [PaymentsModule, AuthModule, IntegrationsModule],
  providers: [PrismaService],
})
export class AppModule {}
