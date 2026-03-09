// ─────────────────────────────────────────────
// guests.service.ts
// ─────────────────────────────────────────────
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Guest } from './guest.entity';
import { CreateGuestDto, UpdateGuestDto } from './guests.dto';

export class GuestsService {
  constructor(
    @InjectRepository(Guest)
    private guestsRepository: Repository<Guest>,
  ) {}

  async findAll(search?: string): Promise<Guest[]> {
    if (search) {
      return this.guestsRepository.find({
        where: [
          { name: ILike(`%${search}%`) },
          { documentNumber: ILike(`%${search}%`) },
        ],
        order: { name: 'ASC' },
        take: 50,
      });
    }
    return this.guestsRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<Guest> {
    const guest = await this.guestsRepository.findOne({
      where: { id },
      relations: ['stays'],
    });
    if (!guest) throw new NotFoundException('Huésped no encontrado');
    return guest;
  }

  async findByDocument(documentNumber: string): Promise<Guest | null> {
    return this.guestsRepository.findOne({ where: { documentNumber } });
  }

  async create(dto: CreateGuestDto): Promise<Guest> {
    const existing = await this.findByDocument(dto.documentNumber);
    if (existing) {
      throw new ConflictException(
        `Ya existe un huésped con el documento ${dto.documentNumber}`,
      );
    }
    const guest = this.guestsRepository.create(dto);
    return this.guestsRepository.save(guest);
  }

  async update(id: string, dto: UpdateGuestDto): Promise<Guest> {
    const guest = await this.findOne(id);
    Object.assign(guest, dto);
    return this.guestsRepository.save(guest);
  }
}
