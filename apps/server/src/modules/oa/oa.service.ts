import { Inject, Injectable } from '@nestjs/common';
import { formDefinitions, formSubmissionHistory, formSubmissions, users } from '@erp/db';
import { and, desc, eq } from 'drizzle-orm';
import type {
  CreateFormDefinitionRequest,
  DecideFormSubmissionRequest,
  FormField,
  SubmitFormRequest,
  UpdateFormDefinitionRequest
} from '@erp/shared';
import { AppError } from '../../common/errors/app-error';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

type SubmissionRow = {
  id: string;
  formId: string;
  formKey: string;
  formTitle: string;
  data: Record<string, string | number | boolean | null>;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  submitterId: string;
  decidedBy: string | null;
  decidedAt: Date | null;
  decisionComment: string | null;
  version: number;
  createdAt: Date;
  submitterName?: string | null;
  decidedByName?: string | null;
};

@Injectable()
export class OaService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  listForms() {
    return this.db.select().from(formDefinitions).orderBy(desc(formDefinitions.createdAt));
  }

  async createForm(input: CreateFormDefinitionRequest, user: RequestUser) {
    const existing = await this.db
      .select({ id: formDefinitions.id })
      .from(formDefinitions)
      .where(eq(formDefinitions.key, input.key))
      .limit(1);
    if (existing[0]) {
      throw new AppError('VALIDATION_ERROR', 409, `表单标识 ${input.key} 已存在`);
    }

    const rows = await this.db
      .insert(formDefinitions)
      .values({
        key: input.key,
        title: input.title,
        description: input.description,
        fields: input.fields,
        createdBy: user.id
      })
      .returning();
    return rows[0];
  }

  async updateForm(input: UpdateFormDefinitionRequest) {
    const rows = await this.db
      .update(formDefinitions)
      .set({
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.fields === undefined ? {} : { fields: input.fields }),
        ...(input.active === undefined ? {} : { active: input.active }),
        version: input.version + 1,
        updatedAt: new Date()
      })
      .where(and(eq(formDefinitions.id, input.id), eq(formDefinitions.version, input.version)))
      .returning();

    const form = rows[0];
    if (!form) throw new AppError('VERSION_CONFLICT', 409);
    return form;
  }

  async submitForm(input: SubmitFormRequest, user: RequestUser) {
    const forms = await this.db
      .select()
      .from(formDefinitions)
      .where(eq(formDefinitions.key, input.formKey))
      .limit(1);
    const form = forms[0];
    if (!form) throw new AppError('NOT_FOUND', 404, '表单不存在');
    if (!form.active) throw new AppError('FORBIDDEN', 400, '该表单已停用，无法提交');

    this.validateData(form.fields as FormField[], input.data);

    const rows = await this.db
      .insert(formSubmissions)
      .values({
        formId: form.id,
        formKey: form.key,
        formTitle: form.title,
        data: input.data,
        submitterId: user.id,
        createdBy: user.id
      })
      .returning();
    return rows[0];
  }

  private validateData(fields: FormField[], data: Record<string, string | number | boolean | null>) {
    for (const field of fields) {
      const value = data[field.key];
      const empty = value === undefined || value === null || value === '';
      if (field.required && empty) {
        throw new AppError('VALIDATION_ERROR', 400, `「${field.label}」为必填项`);
      }
      if (empty) continue;
      if (field.type === 'number' && typeof value !== 'number' && Number.isNaN(Number(value))) {
        throw new AppError('VALIDATION_ERROR', 400, `「${field.label}」必须是数字`);
      }
      if (field.type === 'select' && field.options && !field.options.includes(String(value))) {
        throw new AppError('VALIDATION_ERROR', 400, `「${field.label}」的取值不在选项范围内`);
      }
    }
  }

  async listSubmissions(params: {
    status?: string;
    submitterId?: string;
    approverView?: boolean;
  }): Promise<SubmissionRow[]> {
    const conditions = [];
    if (params.status) {
      conditions.push(eq(formSubmissions.status, params.status as 'pending'));
    }
    if (!params.approverView && params.submitterId) {
      conditions.push(eq(formSubmissions.submitterId, params.submitterId));
    }

    const query = this.db
      .select({
        id: formSubmissions.id,
        formId: formSubmissions.formId,
        formKey: formSubmissions.formKey,
        formTitle: formSubmissions.formTitle,
        data: formSubmissions.data,
        status: formSubmissions.status,
        submitterId: formSubmissions.submitterId,
        decidedBy: formSubmissions.decidedBy,
        decidedAt: formSubmissions.decidedAt,
        decisionComment: formSubmissions.decisionComment,
        version: formSubmissions.version,
        createdAt: formSubmissions.createdAt,
        submitterName: users.displayName
      })
      .from(formSubmissions)
      .leftJoin(users, eq(formSubmissions.submitterId, users.id))
      .$dynamic();

    if (conditions.length) query.where(and(...conditions));
    const rows = await query.orderBy(desc(formSubmissions.createdAt)).limit(200);

    const approverIds = [...new Set(rows.map((row) => row.decidedBy).filter((id): id is string => Boolean(id)))];
    const approverNames = new Map<string, string>();
    if (approverIds.length) {
      const approvers = await this.db
        .select({ id: users.id, displayName: users.displayName })
        .from(users);
      for (const approver of approvers) approverNames.set(approver.id, approver.displayName);
    }

    return rows.map((row) => ({ ...row, decidedByName: approverNames.get(row.decidedBy ?? '') ?? null }));
  }

  async decide(input: DecideFormSubmissionRequest, user: RequestUser) {
    const rows = await this.db
      .update(formSubmissions)
      .set({
        status: input.decision,
        decidedBy: user.id,
        decidedAt: new Date(),
        decisionComment: input.comment,
        version: input.version + 1,
        updatedAt: new Date()
      })
      .where(and(eq(formSubmissions.id, input.id), eq(formSubmissions.version, input.version)))
      .returning();

    const submission = rows[0];
    if (!submission) throw new AppError('VERSION_CONFLICT', 409);

    await this.db.insert(formSubmissionHistory).values({
      submissionId: submission.id,
      action: input.decision,
      comment: input.comment,
      actorId: user.id
    });

    return submission;
  }
}
