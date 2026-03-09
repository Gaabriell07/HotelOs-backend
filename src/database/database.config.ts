import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

export const getDatabaseConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: configService.get<string>('DB_HOST', 'localhost'),
  port: configService.get<number>('DB_PORT', 5432),
  username: configService.get<string>('DB_USERNAME', 'postgres'),
  password: configService.get<string>('DB_PASSWORD', 'password'),
  database: configService.get<string>('DB_NAME', 'hotel_db'),

  // TypeORM will auto-create / sync tables from entities in development
  // Set to false in production and use migrations instead
  synchronize: configService.get<string>('NODE_ENV') !== 'production',

  // Auto-load all entities registered via forFeature()
  autoLoadEntities: true,

  logging: configService.get<string>('NODE_ENV') === 'development',

  ssl:
    configService.get<string>('NODE_ENV') === 'production'
      ? { rejectUnauthorized: false }
      : false,
});
