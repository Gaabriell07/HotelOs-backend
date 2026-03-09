import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { StaysService } from './stays.service';
import { CheckInDto, CheckOutDto } from './stays.dto';

@Controller('stays')
export class StaysController {
  constructor(private staysService: StaysService) {}

  // GET /stays?page=1&limit=20
  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.staysService.findAll(page, limit);
  }

  // GET /stays/:id
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.staysService.findOne(id);
  }

  // GET /stays/room/:roomId/active
  @Get('room/:roomId/active')
  getActiveByRoom(@Param('roomId', ParseUUIDPipe) roomId: string) {
    return this.staysService.getActiveStayByRoom(roomId);
  }

  // POST /stays/check-in
  @Post('check-in')
  checkIn(@Body() dto: CheckInDto) {
    return this.staysService.checkIn(dto);
  }

  // POST /stays/:id/check-out
  @Post(':id/check-out')
  checkOut(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CheckOutDto,
  ) {
    return this.staysService.checkOut(id, dto);
  }

  // POST /rooms/:roomId/cleaning-done  (also available here for convenience)
  @Post('room/:roomId/cleaning-done')
  cleaningDone(@Param('roomId', ParseUUIDPipe) roomId: string) {
    return this.staysService.markCleaningDone(roomId);
  }
}
