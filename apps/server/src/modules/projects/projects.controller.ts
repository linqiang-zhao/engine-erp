import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards
} from '@nestjs/common';
import {
  createProjectSchema,
  idSchema,
  PERMISSIONS,
  updateProjectSchema,
  type CreateProjectRequest,
  type UpdateProjectRequest
} from '@erp/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../types/request-user.interface';
import { ProjectsService } from './projects.service';

@Controller('projects')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROJECT_VIEW)
  list(
    @CurrentUser() user: RequestUser,
    @Query('projectId') projectId?: string
  ) {
    return this.projectsService.list(user, projectId);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROJECT_VIEW)
  findOne(@Param('id', new ZodValidationPipe(idSchema)) id: string) {
    return this.projectsService.findOne(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROJECT_CREATE)
  create(
    @Body(new ZodValidationPipe(createProjectSchema)) body: CreateProjectRequest,
    @CurrentUser() user: RequestUser
  ) {
    return this.projectsService.create(body, user);
  }

  @Put()
  @RequirePermissions(PERMISSIONS.PROJECT_UPDATE)
  update(
    @Body(new ZodValidationPipe(updateProjectSchema)) body: UpdateProjectRequest,
    @CurrentUser() user: RequestUser
  ) {
    return this.projectsService.update(body, user);
  }

  @Delete(':id/:version')
  @RequirePermissions(PERMISSIONS.PROJECT_DELETE)
  remove(
    @Param('id', new ZodValidationPipe(idSchema)) id: string,
    @Param('version', ParseIntPipe) version: number
  ) {
    return this.projectsService.remove(id, version);
  }
}
