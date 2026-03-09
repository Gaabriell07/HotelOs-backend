import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { GuestsService } from './guests.service';
import { CreateGuestDto, UpdateGuestDto } from './guests.dto';

@Controller('guests')
export class GuestsController {
  constructor(private guestsService: GuestsService) {}

  // GET /guests?search=carlos
  @Get()
  findAll(@Query('search') search?: string) {
    return this.guestsService.findAll(search);
  }

  // GET /guests/:id
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.guestsService.findOne(id);
  }

  // GET /guests/document/:documentNumber
  @Get('document/:documentNumber')
  findByDocument(@Param('documentNumber') documentNumber: string) {
    return this.guestsService.findByDocument(documentNumber);
  }

  // POST /guests
  @Post()
  create(@Body() dto: CreateGuestDto) {
    return this.guestsService.create(dto);
  }

  // PATCH /guests/:id
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateGuestDto,
  ) {
    return this.guestsService.update(id, dto);
  }
}
