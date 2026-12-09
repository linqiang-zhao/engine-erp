import { Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import {
  PERMISSIONS,
  createRoleSchema,
  updateRoleDataScopeSchema,
  updateRolePermissionsSchema,
  type CreateRoleRequest,
  type UpdateRoleDataScopeRequest,
  type UpdateRolePermissionsRequest
} from '@erp/shared';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { RolesService } from './roles.service';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get('roles')
  @RequirePermissions(PERMISSIONS.ROLE_MANAGE)
  list() {
    return this.rolesService.list();
  }

  @Post('roles')
  @RequirePermissions(PERMISSIONS.ROLE_MANAGE)
  create(@Body(new ZodValidationPipe(createRoleSchema)) body: CreateRoleRequest) {
    return this.rolesService.createRole(body);
  }

  @Put('roles/:name/permissions')
  @RequirePermissions(PERMISSIONS.ROLE_MANAGE)
  update(
    @Param('name') name: Parameters<RolesService['updatePermissions']>[0],
    @Body(new ZodValidationPipe(updateRolePermissionsSchema))
    body: UpdateRolePermissionsRequest
  ) {
    return this.rolesService.updatePermissions(name, body.permissions);
  }

  @Put('roles/:name/data-scope')
  @RequirePermissions(PERMISSIONS.ROLE_MANAGE)
  updateDataScope(
    @Param('name') name: Parameters<RolesService['updateDataScope']>[0],
    @Body(new ZodValidationPipe(updateRoleDataScopeSchema))
    body: UpdateRoleDataScopeRequest
  ) {
    return this.rolesService.updateDataScope(name, body.dataScope);
  }

  @Get('permissions/catalog')
  @RequirePermissions(PERMISSIONS.SETTINGS_VIEW)
  catalog() {
    return this.rolesService.catalog();
  }
}
