import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(_context: ExecutionContext) {
    // ─── AUTH DESACTIVADO ────────────────────────────────────────────────────
    // El login fue eliminado del frontend. Todos los endpoints son públicos.
    // Para reactivar la autenticación JWT, borra esta línea y descomenta el
    // bloque de abajo.
    return true;

    // ─── Código original (reactivar cuando se vuelva a necesitar login) ──────
    // const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
    //   _context.getHandler(),
    //   _context.getClass(),
    // ]);
    // if (isPublic) return true;
    // return super.canActivate(_context);
  }
}
