import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { getDatabaseConfig } from './database/database.config';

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
})
export class AppModule {}
