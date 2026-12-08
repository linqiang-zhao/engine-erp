import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  changePasswordSchema,
  loginRequestSchema,
  mfaEnableRequestSchema,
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
  enableMfa(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(mfaEnableRequestSchema)) body: Parameters<AuthService['enableMfa']>[1]
  ) {
    return this.authService.enableMfa(user, body);
  }

  @Post('mfa/disable')
  @UseGuards(JwtAuthGuard)
  disableMfa(@CurrentUser() user: RequestUser) {
    return this.authService.disableMfa(user);
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  changePassword(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(changePasswordSchema)) body: Parameters<AuthService['changePassword']>[1]
  ) {
    return this.authService.changePassword(user, body);
  }
}
