import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StaysService } from './stays.service';
import { StaysController } from './stays.controller';
import { Stay } from './stay.entity';
import { Guest } from '../guests/guest.entity';
import { Payment } from '../payments/payment.entity';
import { Room } from '../rooms/room.entity';
import { GatewayModule } from '../gateway/gateway.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Stay, Guest, Payment, Room]),
    GatewayModule,
  ],
  controllers: [StaysController],
  providers: [StaysService],
  exports: [StaysService],
})
export class StaysModule {}
