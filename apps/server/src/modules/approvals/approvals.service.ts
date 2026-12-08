import { Inject, Injectable } from '@nestjs/common';
import { approvalHistory, approvals } from '@erp/db';
import { and, desc, eq } from 'drizzle-orm';
import type { CreateApprovalRequest, DecideApprovalRequest } from '@erp/shared';
import { DataScopeService } from '../../common/services/data-scope.service';
import { AppError } from '../../common/errors/app-error';
import { toDateString } from '../../common/utils/date';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

@Injectable()
export class ApprovalsService {
  constructor(
    @Inject(DATABASE) private readonly db: InjectedDatabase,
    private readonly dataScope: DataScopeService
  ) {}

  async list(
    user: RequestUser,
    params: { projectId?: string; status?: string; requesterId?: string }
  ) {
    const visibleIds = await this.dataScope.visibleUserIds(user);
    const query = this.db.select().from(approvals).$dynamic();
    const conditions = [];
    const scopeCondition = this.dataScope.scopeCondition(approvals.requesterId, visibleIds);
    if (scopeCondition) conditions.push(scopeCondition);
    if (params.projectId) conditions.push(eq(approvals.projectId, params.projectId));
    if (params.status) conditions.push(eq(approvals.status, params.status as 'pending'));
    if (params.requesterId) conditions.push(eq(approvals.requesterId, params.requesterId));
    if (conditions.length) query.where(and(...conditions));
    return query.orderBy(desc(approvals.createdAt));
  }

  async findOne(id: string) {
    const rows = await this.db.select().from(approvals).where(eq(approvals.id, id)).limit(1);
    if (!rows[0]) throw new AppError('NOT_FOUND', 404);
    return rows[0];
  }

  async create(input: CreateApprovalRequest, user: RequestUser) {
    const rows = await this.db
      .insert(approvals)
      .values({
        ...input,
        amount: input.amount === undefined ? undefined : String(input.amount),
        dueDate: toDateString(input.dueDate),
        requesterId: user.id,
        createdBy: user.id
      })
      .returning();
    return rows[0];
  }

  async decide(input: DecideApprovalRequest, user: RequestUser) {
    const rows = await this.db
      .update(approvals)
      .set({
        status: input.decision,
        decidedBy: user.id,
        decidedAt: new Date(),
        decisionComment: input.comment,
        version: input.version + 1,
        updatedAt: new Date()
      })
      .where(and(eq(approvals.id, input.id), eq(approvals.version, input.version)))
      .returning();

    const approval = rows[0];
    if (!approval) throw new AppError('VERSION_CONFLICT', 409);

    await this.db.insert(approvalHistory).values({
      approvalId: approval.id,
      action: input.decision,
      comment: input.comment,
      actorId: user.id
    });

    return approval;
  }
}
