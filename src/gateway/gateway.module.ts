import { Module } from '@nestjs/common';
import { HotelGateway } from './hotel.gateway';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  providers: [HotelGateway],
  exports: [HotelGateway],
})
export class GatewayModule {}
