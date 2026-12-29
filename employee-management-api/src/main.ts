import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { json, urlencoded } from 'express';

let appPromise: Promise<any> | undefined;

const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://ems-frontend-rust-eight.vercel.app',
  'https://ems.mavionaerospace.com',
];

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'],
  });

  app.setGlobalPrefix('api');

  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, Postman, server-to-server)
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Not allowed by CORS: ${origin}`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  });

  await app.init();
  return app;
}

export default async function handler(req: any, res: any) {
  const origin = req.headers?.origin;
  const isAllowedOrigin = origin && ALLOWED_ORIGINS.includes(origin);

  // 1. Always attach CORS headers first (even for errors or preflight)
  if (isAllowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader(
      'Access-Control-Allow-Methods',
      'GET,POST,PUT,PATCH,DELETE,OPTIONS'
    );
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization'
    );
    res.setHeader('Vary', 'Origin');
  }

  // 2. Quick health check to verify function is alive & CORS works
  if (req.url === '/api/health' || req.url === '/health') {
    return res.status(200).json({ ok: true, time: new Date().toISOString() });
  }

  // 3. Respond to preflight OPTIONS immediately before NestJS touches it
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  // 4. Boot NestJS and forward request
  try {
    if (!appPromise) {
      appPromise = bootstrap();
    }

    const app = await appPromise;
    const expressInstance = app.getHttpAdapter().getInstance();

    return expressInstance(req, res);
  } catch (error) {
    console.error('NestJS initialization error:', error);
    appPromise = undefined;

    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}
