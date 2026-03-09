import {
  IsString,
  IsInt,
  IsEnum,
  IsOptional,
  IsUUID,
  Min,
  Max,
  IsNumber,
  MinLength,
  MaxLength,
  Matches,
  IsEmail,
} from 'class-validator';
import { PaymentMethod } from '../payments/payment.entity';

// Full check-in: creates guest (or finds existing) + creates stay + creates payment
export class CheckInDto {
  // ── Room ────────────────────────────────
  @IsUUID()
  roomId: string;

  // ── Guest info ──────────────────────────
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  guestName: string;

  @IsString()
  @MinLength(6)
  @MaxLength(20)
  documentNumber: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9+\-\s()]{7,20}$/, { message: 'Número de teléfono inválido' })
  phone?: string;

  @IsOptional()
  @IsEmail()
  guestEmail?: string;

  // ── Stay details ────────────────────────
  @IsInt()
  @Min(1, { message: 'Mínimo 1 hora' })
  @Max(72, { message: 'Máximo 72 horas' })
  reservedHours: number;

  @IsOptional()
  @IsString()
  notes?: string;

  // ── Payment ─────────────────────────────
  @IsEnum(PaymentMethod, {
    message: `Método de pago inválido. Opciones: ${Object.values(PaymentMethod).join(', ')}`,
  })
  paymentMethod: PaymentMethod;

  // Total amount to charge (frontend calculates: hours * pricePerHour)
  @IsNumber()
  @Min(0)
  amount: number;

  @IsOptional()
  @IsString()
  paymentReference?: string;
}

// Check-out just needs notes (room + stay come from URL params)
export class CheckOutDto {
  @IsOptional()
  @IsString()
  notes?: string;
}
