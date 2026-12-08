import { Body, Controller, Get, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import {
  createTaskSchema,
  idSchema,
  moveTaskSchema,
  PERMISSIONS,
  updateTaskSchema,
  type CreateTaskRequest,
  type MoveTaskRequest,
  type UpdateTaskRequest
} from '@erp/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../types/request-user.interface';
import { BoardsService } from './boards.service';

@Controller('boards')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.BOARD_VIEW)
  listBoards(
    @CurrentUser() user: RequestUser,
    @Query('projectId', new ZodValidationPipe(idSchema)) projectId: string
  ) {
    return this.boardsService.listBoards(user, projectId);
  }

  @Get('tasks')
  @RequirePermissions(PERMISSIONS.BOARD_VIEW)
  listTasks(
    @CurrentUser() user: RequestUser,
    @Query('projectId', new ZodValidationPipe(idSchema)) projectId: string
  ) {
    return this.boardsService.listTasks(user, projectId);
  }

  @Post('tasks')
  @RequirePermissions(PERMISSIONS.TASK_CREATE)
  createTask(
    @Body(new ZodValidationPipe(createTaskSchema)) body: CreateTaskRequest,
    @CurrentUser() user: RequestUser
  ) {
    return this.boardsService.createTask(body, user);
  }

  @Put('tasks')
  @RequirePermissions(PERMISSIONS.TASK_UPDATE)
  updateTask(@Body(new ZodValidationPipe(updateTaskSchema)) body: UpdateTaskRequest) {
    return this.boardsService.updateTask(body);
  }

  @Patch('tasks/move')
  @RequirePermissions(PERMISSIONS.TASK_MOVE)
  moveTask(@Body(new ZodValidationPipe(moveTaskSchema)) body: MoveTaskRequest) {
    return this.boardsService.moveTask(body);
  }
}
