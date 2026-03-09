import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';

import { getDatabaseConfig } from './database/database.config';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

import { AuthModule } from './auth/auth.module';
import { RoomsModule } from './rooms/rooms.module';
import { GuestsModule } from './guests/guests.module';
import { StaysModule } from './stays/stays.module';
import { GatewayModule } from './gateway/gateway.module';

@Module({
  imports: [
    // Config — loads .env file
    ConfigModule.forRoot({ isGlobal: true }),

    // Database — TypeORM with PostgreSQL
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: getDatabaseConfig,
    }),

    // Feature modules
    AuthModule,
    RoomsModule,
    GuestsModule,
    StaysModule,
    GatewayModule,
  ],
  providers: [
    // Apply JWT guard globally to ALL routes
    // Use @Public() decorator on routes that should skip it
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
