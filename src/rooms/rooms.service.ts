import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room, RoomStatus, RoomType } from './room.entity';
import { CreateRoomDto, UpdateRoomDto, UpdateRoomStatusDto } from './rooms.dto';

// Status transition rules:
// available → occupied (check-in)
// occupied  → cleaning (check-out)
// cleaning  → available (cleaning done)
const VALID_TRANSITIONS: Record<RoomStatus, RoomStatus[]> = {
  [RoomStatus.AVAILABLE]: [RoomStatus.OCCUPIED],
  [RoomStatus.OCCUPIED]:  [RoomStatus.CLEANING],
  [RoomStatus.CLEANING]:  [RoomStatus.AVAILABLE],
};

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,
  ) {}

  // ──────────────────────────────────────────
  // Seed: called once on app startup
  // Creates rooms 101-107, 201-207, 301-307
  // ──────────────────────────────────────────
  async seedRooms(): Promise<void> {
    const count = await this.roomsRepository.count();
    if (count > 0) return; // Already seeded

    const floors = [1, 2, 3];
    const roomsPerFloor = 7;

    const rooms: Partial<Room>[] = [];

    for (const floor of floors) {
      for (let i = 1; i <= roomsPerFloor; i++) {
        const number = `${floor}0${i}`;

        // Assign type and price based on room number
        let type: RoomType;
        let pricePerHour: number;

        if (i <= 2) {
          type = RoomType.SUITE;
          pricePerHour = 150;
        } else if (i <= 5) {
          type = RoomType.DOUBLE;
          pricePerHour = 100;
        } else {
          type = RoomType.SINGLE;
          pricePerHour = 60;
        }

        rooms.push({
          number,
          floor,
          type,
          pricePerHour,
          status: RoomStatus.AVAILABLE,
          isActive: true,
        });
      }
    }

    await this.roomsRepository.save(rooms);
    console.log(`✅ Seeded ${rooms.length} rooms`);
  }

  // ──────────────────────────────────────────
  // GET /rooms  — all active rooms
  // ──────────────────────────────────────────
  findAll(): Promise<Room[]> {
    return this.roomsRepository.find({
      where: { isActive: true },
      order: { number: 'ASC' },
    });
  }

  // ──────────────────────────────────────────
  // GET /rooms/:id
  // ──────────────────────────────────────────
  async findOne(id: string): Promise<Room> {
    const room = await this.roomsRepository.findOne({
      where: { id, isActive: true },
    });
    if (!room) throw new NotFoundException(`Habitación ${id} no encontrada`);
    return room;
  }

  // ──────────────────────────────────────────
  // GET /rooms/number/:number (e.g. "101")
  // ──────────────────────────────────────────
  async findByNumber(number: string): Promise<Room> {
    const room = await this.roomsRepository.findOne({ where: { number } });
    if (!room) throw new NotFoundException(`Habitación ${number} no encontrada`);
    return room;
  }

  // ──────────────────────────────────────────
  // POST /rooms
  // ──────────────────────────────────────────
  async create(dto: CreateRoomDto): Promise<Room> {
    const existing = await this.roomsRepository.findOne({
      where: { number: dto.number },
    });
    if (existing) {
      throw new BadRequestException(`Ya existe la habitación ${dto.number}`);
    }
    const room = this.roomsRepository.create(dto);
    return this.roomsRepository.save(room);
  }

  // ──────────────────────────────────────────
  // PATCH /rooms/:id/status
  // Direct status change (bypassing transition rules — used internally)
  // ──────────────────────────────────────────
  async updateStatus(id: string, dto: UpdateRoomStatusDto): Promise<Room> {
    const room = await this.findOne(id);

    const allowed = VALID_TRANSITIONS[room.status];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `No se puede cambiar de "${room.status}" a "${dto.status}". ` +
        `Transición válida: ${allowed.join(', ')}`,
      );
    }

    room.status = dto.status;
    return this.roomsRepository.save(room);
  }

  // Internal: force status without transition check (used by stays service)
  async forceStatus(id: string, status: RoomStatus): Promise<Room> {
    const room = await this.findOne(id);
    room.status = status;
    return this.roomsRepository.save(room);
  }

  // ──────────────────────────────────────────
  // PATCH /rooms/:id
  // ──────────────────────────────────────────
  async update(id: string, dto: UpdateRoomDto): Promise<Room> {
    const room = await this.findOne(id);
    Object.assign(room, dto);
    return this.roomsRepository.save(room);
  }

  // ──────────────────────────────────────────
  // GET /rooms/dashboard  — summary stats
  // ──────────────────────────────────────────
  async getDashboardStats() {
    const rooms = await this.findAll();
    return {
      total:     rooms.length,
      available: rooms.filter((r) => r.status === RoomStatus.AVAILABLE).length,
      occupied:  rooms.filter((r) => r.status === RoomStatus.OCCUPIED).length,
      cleaning:  rooms.filter((r) => r.status === RoomStatus.CLEANING).length,
      rooms,
    };
  }
}
