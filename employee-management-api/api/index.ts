import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module.js';
import { json, urlencoded } from 'express';

let appPromise: Promise<any> | undefined;

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
  app.setGlobalPrefix('api');
  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));
  app.enableCors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  });
  await app.init();
  return app;
}

export default async function handler(req: any, res: any) {
  const origin = req.headers?.origin || '';

  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Vary', 'Origin');
  }

  // Debug headers to prove the handler ran for ANY route
  res.setHeader('X-CORS-Debug', 'v3');
  res.setHeader('X-Incoming-Url', req.url || 'unknown');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.url === '/api/health' || req.url === '/health') {
    return res.status(200).json({
      ok: true,
      origin: origin || 'none',
      version: 'v3',
      url: req.url,
    });
  }

  try {
    if (!appPromise) appPromise = bootstrap();
    const app = await appPromise;
    const expressInstance = app.getHttpAdapter().getInstance();
    return expressInstance(req, res);
  } catch (error) {
    console.error('NestJS initialization error:', error);
    appPromise = undefined;
    return res.status(500).json({ message: 'Internal server error' });
  }
}
