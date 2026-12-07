import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { PERMISSIONS } from '@erp/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequireMfa, RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { RequestUser } from '../../types/request-user.interface';
import { BackupService } from './backup.service';

@Controller('backup')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BackupController {
  constructor(private readonly backupService: BackupService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.BACKUP_RUN)
  list() {
    return this.backupService.list();
  }

  @Post('run')
  @RequireMfa()
  @RequirePermissions(PERMISSIONS.BACKUP_RUN)
  create(@CurrentUser() user: RequestUser) {
    return this.backupService.create(user);
  }

  @Post('restore')
  @RequireMfa()
  @RequirePermissions(PERMISSIONS.BACKUP_RESTORE)
  restore(@Body('fileName') fileName: string, @CurrentUser() user: RequestUser) {
    return this.backupService.restore(fileName, user);
  }

  @Delete()
  @RequireMfa()
  @RequirePermissions(PERMISSIONS.BACKUP_RESTORE)
  remove(@Body('fileName') fileName: string) {
    return this.backupService.remove(fileName);
  }
}
