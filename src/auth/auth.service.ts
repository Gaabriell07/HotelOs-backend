import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { LoginDto, RegisterUserDto } from './auth.dto';
import { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  // ──────────────────────────────────────────
  // Login
  // ──────────────────────────────────────────
  async login(dto: LoginDto) {
    // Explicitly select password (it's hidden by default via select: false)
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email: dto.email })
      .andWhere('user.isActive = true')
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isValid = await user.validatePassword(dto.password);
    if (!isValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const token = this.generateToken(user);
    return {
      accessToken: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
  }

  // ──────────────────────────────────────────
  // Register (used to create receptionists)
  // ──────────────────────────────────────────
  async register(dto: RegisterUserDto) {
    const exists = await this.usersRepository.findOne({
      where: { email: dto.email },
    });

    if (exists) {
      throw new ConflictException('Ya existe un usuario con ese email');
    }

    const user = this.usersRepository.create(dto);
    await this.usersRepository.save(user);

    const token = this.generateToken(user);
    return {
      accessToken: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
  }

  // ──────────────────────────────────────────
  // Get current user profile
  // ──────────────────────────────────────────
  async getProfile(userId: string) {
    return this.usersRepository.findOne({ where: { id: userId } });
  }

  // ──────────────────────────────────────────
  // Helpers
  // ──────────────────────────────────────────
  private generateToken(user: User): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
    };
    return this.jwtService.sign(payload);
  }
}
