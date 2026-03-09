import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Stay } from '../stays/stay.entity';

// The 3 possible states of a room — flow: available → occupied → cleaning → available
export enum RoomStatus {
  AVAILABLE = 'available',
  OCCUPIED  = 'occupied',
  CLEANING  = 'cleaning',
}

// Room type determines base price per hour
export enum RoomType {
  SINGLE = 'single',
  DOUBLE = 'double',
  SUITE  = 'suite',
}

@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // e.g. "101", "202", "305"
  @Column({ unique: true, length: 10 })
  number: string;

  @Column({ type: 'int' })
  floor: number;

  @Column({
    type: 'enum',
    enum: RoomType,
    default: RoomType.SINGLE,
  })
  type: RoomType;

  @Column({
    type: 'enum',
    enum: RoomStatus,
    default: RoomStatus.AVAILABLE,
  })
  status: RoomStatus;

  // Price per hour in local currency (e.g. PEN soles)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 50.00 })
  pricePerHour: number;

  @Column({ default: true })
  isActive: boolean;

  // ──────────────────────────────────────────
  // Relations
  // ──────────────────────────────────────────
  @OneToMany(() => Stay, (stay) => stay.room)
  stays: Stay[];

  // ──────────────────────────────────────────
  // Timestamps
  // ──────────────────────────────────────────
  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
