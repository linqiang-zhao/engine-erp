import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import {
  PERMISSIONS,
  createUserRequestSchema,
  setUserActiveSchema,
  updateUserDepartmentSchema,
  updateUserRequestSchema,
  updateUserRoleSchema
} from '@erp/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../types/request-user.interface';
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

  /** 用户自行选择所属部门 */
  @Patch('me/department')
  updateMyDepartment(
    @CurrentUser() actor: RequestUser,
    @Body(new ZodValidationPipe(updateUserDepartmentSchema))
    body: { departmentId: string | null }
  ) {
    return this.usersService.updateMyDepartment(actor.id, body.departmentId);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  create(
    @CurrentUser() actor: RequestUser,
    @Body(new ZodValidationPipe(createUserRequestSchema)) body: Parameters<UsersService['create']>[0]
  ) {
    return this.usersService.create(body, actor);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  update(
    @Param('id') id: string,
    @CurrentUser() actor: RequestUser,
    @Body(new ZodValidationPipe(updateUserRequestSchema)) body: Parameters<UsersService['update']>[1]
  ) {
    return this.usersService.update(id, body, actor);
  }

  @Patch(':id/active')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  setActive(
    @Param('id') id: string,
    @CurrentUser() actor: RequestUser,
    @Body(new ZodValidationPipe(setUserActiveSchema)) body: { active: boolean }
  ) {
    return this.usersService.setActive(id, body.active, actor);
  }

  @Patch(':id/role')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  updateRole(
    @Param('id') id: string,
    @CurrentUser() actor: RequestUser,
    @Body(new ZodValidationPipe(updateUserRoleSchema)) body: { role: Parameters<UsersService['updateRole']>[1] }
  ) {
    return this.usersService.updateRole(id, body.role, actor);
  }

  @Post(':id/reset-password')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  resetPassword(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.usersService.resetPassword(id, actor);
  }
}
