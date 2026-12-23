
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { json, urlencoded } from 'express';

let appPromise: Promise<any> | undefined;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));

  app.enableCors({
    origin: [
      'http://localhost:5173',
      'https://ems-frontend-rust-eight.vercel.app',
      'https://ems-frontend-r9o4xvkiw-mavions-projects.vercel.app',
      'https://ems.mavionaerospace.com', 
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  await app.init();

  return app;
}

export default async function handler(req: any, res: any) {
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
