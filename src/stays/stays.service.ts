import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Stay, StayStatus } from './stay.entity';
import { Guest } from '../guests/guest.entity';
import { Payment } from '../payments/payment.entity';
import { Room, RoomStatus } from '../rooms/room.entity';
import { CheckInDto, CheckOutDto } from './stays.dto';
import { HotelGateway } from '../gateway/hotel.gateway';

@Injectable()
export class StaysService {
  constructor(
    @InjectRepository(Stay)
    private staysRepository: Repository<Stay>,

    @InjectRepository(Guest)
    private guestsRepository: Repository<Guest>,

    @InjectRepository(Payment)
    private paymentsRepository: Repository<Payment>,

    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,

    private hotelGateway: HotelGateway,
  ) {}

  // ──────────────────────────────────────────
  // CHECK-IN
  // POST /stays/check-in
  // ──────────────────────────────────────────
  async checkIn(dto: CheckInDto): Promise<Stay> {
    // 1. Validate room exists and is available
    const room = await this.roomsRepository.findOne({
      where: { id: dto.roomId, isActive: true },
    });
    if (!room) throw new NotFoundException('Habitación no encontrada');
    if (room.status !== RoomStatus.AVAILABLE) {
      throw new BadRequestException(
        `La habitación ${room.number} no está disponible (estado: ${room.status})`,
      );
    }

    // 2. Find or create guest by document number
    let guest = await this.guestsRepository.findOne({
      where: { documentNumber: dto.documentNumber },
    });
    if (!guest) {
      guest = this.guestsRepository.create({
        name: dto.guestName,
        documentNumber: dto.documentNumber,
        phone: dto.phone,
        email: dto.guestEmail,
      });
      await this.guestsRepository.save(guest);
    }

    // 3. Calculate times
    const checkInAt = new Date();
    const estimatedCheckOutAt = new Date(
      checkInAt.getTime() + dto.reservedHours * 60 * 60 * 1000,
    );

    // 4. Create payment record
    const payment = this.paymentsRepository.create({
      amount: dto.amount,
      method: dto.paymentMethod,
      reference: dto.paymentReference,
    });
    await this.paymentsRepository.save(payment);

    // 5. Create stay
    const stay = this.staysRepository.create({
      room,
      guest,
      payment,
      checkInAt,
      reservedHours: dto.reservedHours,
      estimatedCheckOutAt,
      status: StayStatus.ACTIVE,
      notes: dto.notes,
    });
    await this.staysRepository.save(stay);

    // 6. Update room status → OCCUPIED
    room.status = RoomStatus.OCCUPIED;
    await this.roomsRepository.save(room);

    // 7. Emit real-time event to all connected clients
    this.hotelGateway.emitRoomStatusChange({
      roomId: room.id,
      roomNumber: room.number,
      status: RoomStatus.OCCUPIED,
      stay: {
        id: stay.id,
        guestName: guest.name,
        checkInAt,
        estimatedCheckOutAt,
        reservedHours: dto.reservedHours,
      },
    });

    return this.findOne(stay.id);
  }

  // ──────────────────────────────────────────
  // CHECK-OUT
  // POST /stays/:id/check-out
  // ──────────────────────────────────────────
  async checkOut(stayId: string, dto: CheckOutDto): Promise<Stay> {
    const stay = await this.findOne(stayId);

    if (stay.status !== StayStatus.ACTIVE) {
      throw new BadRequestException('Esta estadía ya fue completada');
    }

    // 1. Update stay
    stay.checkOutAt = new Date();
    stay.status = StayStatus.COMPLETED;
    if (dto.notes) stay.notes = dto.notes;
    await this.staysRepository.save(stay);

    // 2. Update room status → CLEANING
    const room = stay.room;
    room.status = RoomStatus.CLEANING;
    await this.roomsRepository.save(room);

    // 3. Emit real-time event
    this.hotelGateway.emitRoomStatusChange({
      roomId: room.id,
      roomNumber: room.number,
      status: RoomStatus.CLEANING,
      stay: null,
    });

    return stay;
  }

  // ──────────────────────────────────────────
  // MARK CLEANING DONE → AVAILABLE
  // POST /rooms/:roomId/cleaning-done
  // ──────────────────────────────────────────
  async markCleaningDone(roomId: string): Promise<Room> {
    const room = await this.roomsRepository.findOne({
      where: { id: roomId },
    });
    if (!room) throw new NotFoundException('Habitación no encontrada');
    if (room.status !== RoomStatus.CLEANING) {
      throw new BadRequestException('La habitación no está en estado de limpieza');
    }

    room.status = RoomStatus.AVAILABLE;
    await this.roomsRepository.save(room);

    // Emit real-time event
    this.hotelGateway.emitRoomStatusChange({
      roomId: room.id,
      roomNumber: room.number,
      status: RoomStatus.AVAILABLE,
      stay: null,
    });

    return room;
  }

  // ──────────────────────────────────────────
  // GET /stays/:id
  // ──────────────────────────────────────────
  async findOne(id: string): Promise<Stay> {
    const stay = await this.staysRepository.findOne({
      where: { id },
      relations: ['room', 'guest', 'payment'],
    });
    if (!stay) throw new NotFoundException('Estadía no encontrada');
    return stay;
  }

  // ──────────────────────────────────────────
  // GET /stays/room/:roomId/active
  // Get current active stay for a room
  // ──────────────────────────────────────────
  async getActiveStayByRoom(roomId: string): Promise<Stay | null> {
    return this.staysRepository.findOne({
      where: { room: { id: roomId }, status: StayStatus.ACTIVE },
      relations: ['room', 'guest', 'payment'],
      order: { checkInAt: 'DESC' },
    });
  }

  // ──────────────────────────────────────────
  // GET /stays  — paginated history
  // ──────────────────────────────────────────
  async findAll(page = 1, limit = 20) {
    const [stays, total] = await this.staysRepository.findAndCount({
      relations: ['room', 'guest', 'payment'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });

    return {
      data: stays,
      total,
      page,
      lastPage: Math.ceil(total / limit),
    };
  }
}
