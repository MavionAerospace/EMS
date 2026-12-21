import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { json, urlencoded } from 'express';

let appHandler;
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // INCREASE PAYLOAD LIMIT FOR PDF DOCUMENTS
  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));

app.enableCors({
  origin: [
    'http://localhost:5173',
    'https://ems-frontend-rust-eight.vercel.app',
    'https://ems-frontend-r9o4xvkiw-mavions-projects.vercel.app',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
});

  await app.init();
  appHandler = app.getHttpAdapter().getInstance();

  if (process.env.NODE_ENV === 'development') {
    await app.listen(process.env.PORT || 3000);
  }
}

bootstrap();
export default appHandler;