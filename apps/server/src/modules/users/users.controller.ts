import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import {
  PERMISSIONS,
  createUserRequestSchema,
  updateUserRoleSchema
} from '@erp/shared';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  list() {
    return this.usersService.list();
  }

  @Post()
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  create(
    @Body(new ZodValidationPipe(createUserRequestSchema)) body: Parameters<UsersService['create']>[0]
  ) {
    return this.usersService.create(body);
  }

  @Patch(':id/role')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  updateRole(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateUserRoleSchema)) body: { role: Parameters<UsersService['updateRole']>[1] }
  ) {
    return this.usersService.updateRole(id, body.role);
  }
}
