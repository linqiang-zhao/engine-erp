import { Body, Controller, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import {
  createFormDefinitionSchema,
  decideFormSubmissionSchema,
  FORM_SUBMISSION_STATUSES,
  idSchema,
  PERMISSIONS,
  submitFormSchema,
  updateFormDefinitionSchema,
  type CreateFormDefinitionRequest,
  type DecideFormSubmissionRequest,
  type SubmitFormRequest,
  type UpdateFormDefinitionRequest
} from '@erp/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../types/request-user.interface';
import { OaService } from './oa.service';

@Controller('oa')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OaController {
  constructor(private readonly oaService: OaService) {}

  @Get('forms')
  @RequirePermissions(PERMISSIONS.OA_VIEW)
  listForms() {
    return this.oaService.listForms();
  }

  @Post('forms')
  @RequirePermissions(PERMISSIONS.OA_FORM_MANAGE)
  createForm(
    @Body(new ZodValidationPipe(createFormDefinitionSchema)) body: CreateFormDefinitionRequest,
    @CurrentUser() user: RequestUser
  ) {
    return this.oaService.createForm(body, user);
  }

  @Patch('forms/:id')
  @RequirePermissions(PERMISSIONS.OA_FORM_MANAGE)
  updateForm(
    @Param('id', new ZodValidationPipe(idSchema)) id: string,
    @Body(new ZodValidationPipe(updateFormDefinitionSchema.omit({ id: true }))) body: Omit<UpdateFormDefinitionRequest, 'id'> & { version: number }
  ) {
    return this.oaService.updateForm({ ...body, id });
  }

  @Get('submissions')
  @RequirePermissions(PERMISSIONS.OA_VIEW)
  listSubmissions(
    @CurrentUser() user: RequestUser,
    @Query('status') status?: string,
    @Query('scope') scope?: string
  ) {
    return this.oaService.listSubmissions({
      status: status && FORM_SUBMISSION_STATUSES.includes(status as never) ? status : undefined,
      submitterId: user.id,
      approverView: scope === 'approvals'
    });
  }

  @Post('submissions')
  @RequirePermissions(PERMISSIONS.OA_SUBMIT)
  submit(
    @Body(new ZodValidationPipe(submitFormSchema)) body: SubmitFormRequest,
    @CurrentUser() user: RequestUser
  ) {
    return this.oaService.submitForm(body, user);
  }

  @Put('submissions/decide')
  @RequirePermissions(PERMISSIONS.OA_APPROVE)
  decide(
    @Body(new ZodValidationPipe(decideFormSubmissionSchema)) body: DecideFormSubmissionRequest,
    @CurrentUser() user: RequestUser
  ) {
    return this.oaService.decide(body, user);
  }
}
