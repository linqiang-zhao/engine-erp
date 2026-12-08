import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import {
  createDepartmentSchema,
  idSchema,
  PERMISSIONS,
  updateDepartmentSchema,
  type CreateDepartmentRequest,
  type UpdateDepartmentRequest
} from '@erp/shared';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DepartmentsService } from './departments.service';

@Controller('departments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.SETTINGS_VIEW)
  list() {
    return this.departmentsService.list();
  }

  @Post()
  @RequirePermissions(PERMISSIONS.DEPARTMENT_MANAGE)
  create(@Body(new ZodValidationPipe(createDepartmentSchema)) body: CreateDepartmentRequest) {
    return this.departmentsService.create(body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.DEPARTMENT_MANAGE)
  update(
    @Param('id', new ZodValidationPipe(idSchema)) id: string,
    @Body(new ZodValidationPipe(updateDepartmentSchema)) body: UpdateDepartmentRequest
  ) {
    return this.departmentsService.update(id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.DEPARTMENT_MANAGE)
  remove(@Param('id', new ZodValidationPipe(idSchema)) id: string) {
    return this.departmentsService.remove(id);
  }
}
