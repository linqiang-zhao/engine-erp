import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import {
  APPROVAL_STATUSES,
  createApprovalSchema,
  decideApprovalSchema,
  idSchema,
  PERMISSIONS,
  type CreateApprovalRequest,
  type DecideApprovalRequest
} from '@erp/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../types/request-user.interface';
import { ApprovalsService } from './approvals.service';

@Controller('approvals')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.APPROVAL_VIEW)
  list(
    @CurrentUser() user: RequestUser,
    @Query('projectId') projectId?: string,
    @Query('status') status?: string,
    @Query('requesterId') requesterId?: string
  ) {
    return this.approvalsService.list(user, {
      projectId,
      status: status && APPROVAL_STATUSES.includes(status as never) ? status : undefined,
      requesterId
    });
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.APPROVAL_VIEW)
  findOne(@Param('id', new ZodValidationPipe(idSchema)) id: string) {
    return this.approvalsService.findOne(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.APPROVAL_CREATE)
  create(
    @Body(new ZodValidationPipe(createApprovalSchema)) body: CreateApprovalRequest,
    @CurrentUser() user: RequestUser
  ) {
    return this.approvalsService.create(body, user);
  }

  @Put('decide')
  @RequirePermissions(PERMISSIONS.APPROVAL_DECIDE)
  decide(
    @Body(new ZodValidationPipe(decideApprovalSchema)) body: DecideApprovalRequest,
    @CurrentUser() user: RequestUser
  ) {
    return this.approvalsService.decide(body, user);
  }
}
