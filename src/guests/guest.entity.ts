import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Stay } from '../stays/stay.entity';

@Entity('guests')
export class Guest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 150 })
  name: string;

  // DNI or passport number
  @Column({ unique: true, length: 20 })
  documentNumber: string;

  @Column({ length: 20, nullable: true })
  phone: string;

  @Column({ length: 150, nullable: true })
  email: string;

  // ──────────────────────────────────────────
  // Relations
  // ──────────────────────────────────────────
  @OneToMany(() => Stay, (stay) => stay.guest)
  stays: Stay[];

  // ──────────────────────────────────────────
  // Timestamps
  // ──────────────────────────────────────────
  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
