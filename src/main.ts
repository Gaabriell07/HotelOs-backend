import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { RoomsService } from './rooms/rooms.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // ──────────────────────────────────────────
  // Global pipes — validate all incoming DTOs
  // ──────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,          // strip unknown properties
      forbidNonWhitelisted: true,
      transform: true,          // auto-transform types (string → number etc.)
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // ──────────────────────────────────────────
  // CORS
  // ──────────────────────────────────────────
  app.enableCors({
    origin: configService.get<string>('CORS_ORIGIN', 'http://localhost:5173'),
    credentials: true,
  });

  // ──────────────────────────────────────────
  // Global prefix
  // ──────────────────────────────────────────
  app.setGlobalPrefix('api');

  // ──────────────────────────────────────────
  // Seed rooms on startup (only if DB is empty)
  // ──────────────────────────────────────────
  const roomsService = app.get(RoomsService);
  await roomsService.seedRooms();

  // ──────────────────────────────────────────
  // Start server
  // ──────────────────────────────────────────
  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);

  console.log(`\n🏨 Hotel Backend running on: http://localhost:${port}/api`);
  console.log(`🔌 WebSocket available at: ws://localhost:${port}/hotel\n`);
}

bootstrap();
