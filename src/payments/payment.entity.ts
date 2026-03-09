import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Stay } from '../stays/stay.entity';

export enum PaymentMethod {
  CASH     = 'cash',
  CARD     = 'card',
  TRANSFER = 'transfer',
}

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // ──────────────────────────────────────────
  // Relations
  // ──────────────────────────────────────────
  @OneToOne(() => Stay, (stay) => stay.payment)
  @JoinColumn()
  stay: Stay;

  // ──────────────────────────────────────────
  // Payment data
  // ──────────────────────────────────────────
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({
    type: 'enum',
    enum: PaymentMethod,
    default: PaymentMethod.CASH,
  })
  method: PaymentMethod;

  // Reference number for card/transfer payments
  @Column({ length: 100, nullable: true })
  reference: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  // ──────────────────────────────────────────
  // Timestamps
  // ──────────────────────────────────────────
  @CreateDateColumn()
  paidAt: Date;
}
