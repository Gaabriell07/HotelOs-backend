import { Module } from '@nestjs/common';
import { HotelGateway } from './hotel.gateway';

@Module({
  providers: [HotelGateway],
  exports: [HotelGateway],
})
export class GatewayModule {}
