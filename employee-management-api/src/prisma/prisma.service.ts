import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import 'dotenv/config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      // Wait 15s for Neon to wake up
      connectionTimeoutMillis: 15000,
      // Close idle connections after 5 seconds (BEFORE Neon's 5-minute sleep)
      idleTimeoutMillis: 5000,
      max: 10,
    });

    // CRITICAL: This listener is what actually prevents the crash.
    // When Neon sleeps, it closes the connection. The pool emits an 'error'
    // event. Without this listener, Node.js crashes.
    pool.on('error', (err) => {
      this.logger.warn('Dead connection removed from pool:', err.message);
    });

    const adapter = new PrismaPg(pool);
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Database connected successfully');
  }
}