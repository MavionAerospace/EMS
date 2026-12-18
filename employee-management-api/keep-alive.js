import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import 'dotenv/config';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 15000, // Wait up to 15 seconds for Neon to wake up
  idleTimeoutMillis: 10000,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

console.log(
  '⏳ Keep-alive script started. Pinging database every 4 minutes...',
);

// Ping immediately on start
prisma.$queryRaw`SELECT 1`
  .then(() =>
    console.log(
      `[${new Date().toLocaleTimeString()}] Initial ping successful. Database is awake.`,
    ),
  )
  .catch((err) => console.error('Initial ping failed:', err.message));

// Then ping every 4 minutes
setInterval(
  async () => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log(
        `[${new Date().toLocaleTimeString()}] Database pinged successfully. Neon stays awake!`,
      );
    } catch (error) {
      console.error('Ping failed:', error.message);
    }
  },
  4 * 60 * 1000,
);
