import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { RequestUser } from '../../types/request-user.interface';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const header = String(request.headers.authorization ?? '');
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw new UnauthorizedException();

    try {
      const payload = this.jwtService.verify<Record<string, unknown>>(token, {
        secret: this.config.get<string>('jwt.accessSecret')
      });
      request.user = {
        id: String(payload.sub),
        email: String(payload.email),
        phone: payload.phone ? String(payload.phone) : undefined,
        displayName: String(payload.displayName),
        role: payload.role as RequestUser['role'],
        active: payload.active === undefined ? true : Boolean(payload.active),
        mfaEnabled: Boolean(payload.mfaEnabled),
        mfaVerified: Boolean(payload.mfaVerified),
        remoteVerified: Boolean(payload.remoteVerified)
      } satisfies RequestUser;
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
