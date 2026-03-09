import {
  Controller, Post, Get, Body,
  HttpCode, HttpStatus, Headers, UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { LoginDto, RegisterUserDto } from './auth.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {}

  // POST /auth/login — público, cualquiera puede intentar login
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // POST /auth/register — protegido con header secreto
  // Solo tú (el admin/dev) puedes crear cuentas
  // Header requerido: x-admin-secret: <valor del .env>
  @Public()
  @Post('register')
  register(
    @Headers('x-admin-secret') secret: string,
    @Body() dto: RegisterUserDto,
  ) {
    const adminSecret = this.configService.get<string>('ADMIN_SECRET');

    if (!secret || secret !== adminSecret) {
      throw new UnauthorizedException('No autorizado para crear cuentas');
    }

    return this.authService.register(dto);
  }

  // GET /auth/me — retorna el usuario autenticado actual
  @Get('me')
  getProfile(@CurrentUser() user: { id: string }) {
    return this.authService.getProfile(user.id);
  }
}
