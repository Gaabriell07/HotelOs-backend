import {
  IsEnum,
  IsString,
  IsInt,
  IsNumber,
  Min,
  Max,
  IsOptional,
  Length,
} from 'class-validator';
import { RoomStatus, RoomType } from './room.entity';

export class CreateRoomDto {
  @IsString()
  @Length(2, 10)
  number: string;

  @IsInt()
  @Min(1)
  @Max(20)
  floor: number;

  @IsEnum(RoomType)
  type: RoomType;

  @IsNumber()
  @Min(1)
  pricePerHour: number;
}

export class UpdateRoomStatusDto {
  @IsEnum(RoomStatus, {
    message: `Estado inválido. Valores posibles: ${Object.values(RoomStatus).join(', ')}`,
  })
  status: RoomStatus;
}

export class UpdateRoomDto {
  @IsOptional()
  @IsEnum(RoomType)
  type?: RoomType;

  @IsOptional()
  @IsNumber()
  @Min(1)
  pricePerHour?: number;
}
