import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  loginRequestSchema,
  mfaVerifySchema,
  refreshTokenSchema,
  registerRequestSchema,
  type LoginResponse,
  type MeResponse,
  type MfaChallenge
} from '@erp/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../types/request-user.interface';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(
    @Body(new ZodValidationPipe(loginRequestSchema)) body: Parameters<AuthService['login']>[0]
  ): Promise<LoginResponse | MfaChallenge> {
    return this.authService.login(body);
  }

  @Post('register')
  register(
    @Body(new ZodValidationPipe(registerRequestSchema)) body: Parameters<AuthService['register']>[0]
  ): Promise<LoginResponse> {
    return this.authService.register(body);
  }

  @Post('mfa/verify')
  verifyMfa(
    @Body(new ZodValidationPipe(mfaVerifySchema)) body: Parameters<AuthService['verifyMfa']>[0]
  ): Promise<LoginResponse> {
    return this.authService.verifyMfa(body);
  }

  @Post('refresh')
  refresh(
    @Body(new ZodValidationPipe(refreshTokenSchema)) body: Parameters<AuthService['refresh']>[0]
  ): Promise<LoginResponse> {
    return this.authService.refresh(body);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: RequestUser): Promise<MeResponse> {
    return this.authService.me(user);
  }

  @Post('mfa/setup')
  @UseGuards(JwtAuthGuard)
  setupMfa(@CurrentUser() user: RequestUser) {
    return this.authService.setupMfa(user);
  }

  @Post('mfa/enable')
  @UseGuards(JwtAuthGuard)
  enableMfa(@CurrentUser() user: RequestUser, @Body('code') code: string) {
    return this.authService.enableMfa(user, code);
  }
}
