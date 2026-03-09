import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Room } from '../rooms/room.entity';
import { Guest } from '../guests/guest.entity';
import { Payment } from '../payments/payment.entity';

export enum StayStatus {
  ACTIVE    = 'active',    // guest is currently checked in
  COMPLETED = 'completed', // guest checked out
  CANCELLED = 'cancelled',
}

@Entity('stays')
export class Stay {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // ──────────────────────────────────────────
  // Relations
  // ──────────────────────────────────────────
  @ManyToOne(() => Room, (room) => room.stays, { eager: true })
  @JoinColumn()
  room: Room;

  @ManyToOne(() => Guest, (guest) => guest.stays, { eager: true })
  @JoinColumn()
  guest: Guest;

  @OneToOne(() => Payment, (payment) => payment.stay, {
    nullable: true,
    eager: true,
    cascade: true,
  })
  payment: Payment;

  // ──────────────────────────────────────────
  // Timing
  // ──────────────────────────────────────────
  @Column({ type: 'timestamptz' })
  checkInAt: Date;

  // Number of hours contracted at check-in
  @Column({ type: 'int' })
  reservedHours: number;

  // Calculated from checkInAt + reservedHours
  @Column({ type: 'timestamptz' })
  estimatedCheckOutAt: Date;

  // Actual checkout time (null while guest is still in)
  @Column({ type: 'timestamptz', nullable: true })
  checkOutAt: Date;

  @Column({
    type: 'enum',
    enum: StayStatus,
    default: StayStatus.ACTIVE,
  })
  status: StayStatus;

  @Column({ type: 'text', nullable: true })
  notes: string;

  // ──────────────────────────────────────────
  // Timestamps
  // ──────────────────────────────────────────
  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
