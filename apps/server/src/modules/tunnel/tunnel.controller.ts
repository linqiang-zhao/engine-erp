import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { PERMISSIONS } from '@erp/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireMfa, RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { RequestUser } from '../../types/request-user.interface';
import { TunnelService } from './tunnel.service';

@Controller('tunnel')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TunnelController {
  constructor(private readonly tunnelService: TunnelService) {}

  @Get('status')
  status() {
    return this.tunnelService.status();
  }

  @Get('config')
  @RequirePermissions(PERMISSIONS.HOST_CONFIGURE)
  config() {
    return this.tunnelService.getConfig();
  }

  @Get('checks')
  @RequireMfa()
  @RequirePermissions(PERMISSIONS.REMOTE_TOGGLE)
  checks(@CurrentUser() user: RequestUser) {
    return this.tunnelService.checks(user);
  }

  @Post('toggle')
  @RequireMfa()
  @RequirePermissions(PERMISSIONS.REMOTE_TOGGLE)
  toggle(@Body('enabled') enabled: boolean, @CurrentUser() user: RequestUser) {
    return this.tunnelService.toggle(Boolean(enabled), user);
  }
}
