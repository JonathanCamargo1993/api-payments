import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    if (!process.env.DATABASE_URL) {
      dotenv.config();
    }

    const pgbouncerUrl = process.env.PGBOUNCER_URL;
    const usePgbouncer = (process.env.USE_PGBOUNCER || 'false').toLowerCase() === 'true';

    let finalUrl: string | undefined = undefined;

    if (pgbouncerUrl) {
      finalUrl = pgbouncerUrl;
    } else if (usePgbouncer && process.env.PGBOUNCER_HOST) {
      const user =
        process.env.PGBOUNCER_USER || process.env.DB_USER || process.env.POSTGRES_USER || 'user';
      const pass =
        process.env.PGBOUNCER_PASSWORD ||
        process.env.DB_PASSWORD ||
        process.env.POSTGRES_PASSWORD ||
        'password';
      const host = process.env.PGBOUNCER_HOST;
      const port = process.env.PGBOUNCER_PORT || '6432';
      const db =
        process.env.PGBOUNCER_DB || process.env.DB_NAME || process.env.POSTGRES_DB || 'payments';
      const ssl = process.env.PGBOUNCER_SSLMODE || 'disable';
      finalUrl = `postgresql://${user}:${pass}@${host}:${port}/${db}?sslmode=${ssl}`;
    }

    if (finalUrl) {
      super({ datasources: { db: { url: finalUrl } } });
    } else {
      super();
    }
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
