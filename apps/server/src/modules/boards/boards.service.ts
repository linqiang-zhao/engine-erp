import { Inject, Injectable } from '@nestjs/common';
import { boards, tasks } from '@erp/db';
import { and, asc, eq } from 'drizzle-orm';
import type { CreateTaskRequest, MoveTaskRequest, UpdateTaskRequest } from '@erp/shared';
import { DataScopeService } from '../../common/services/data-scope.service';
import { AppError } from '../../common/errors/app-error';
import { toDateString } from '../../common/utils/date';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

@Injectable()
export class BoardsService {
  constructor(
    @Inject(DATABASE) private readonly db: InjectedDatabase,
    private readonly dataScope: DataScopeService
  ) {}

  async listBoards(user: RequestUser, projectId: string) {
    const visibleIds = await this.dataScope.visibleUserIds(user);
    const conditions = [eq(boards.projectId, projectId)];
    const scopeCondition = this.dataScope.scopeCondition(boards.createdBy, visibleIds);
    if (scopeCondition) conditions.push(scopeCondition);
    return this.db.select().from(boards).where(and(...conditions));
  }

  async listTasks(user: RequestUser, projectId: string) {
    const visibleIds = await this.dataScope.visibleUserIds(user);
    const conditions = [eq(tasks.projectId, projectId)];
    const scopeCondition = this.dataScope.scopeCondition(tasks.createdBy, visibleIds);
    if (scopeCondition) conditions.push(scopeCondition);
    return this.db
      .select()
      .from(tasks)
      .where(and(...conditions))
      .orderBy(asc(tasks.status), asc(tasks.dueDate));
  }

  async createTask(input: CreateTaskRequest, user: RequestUser) {
    const rows = await this.db
      .insert(tasks)
      .values({
        ...input,
        dueDate: toDateString(input.dueDate),
        createdBy: user.id
      })
      .returning();
    return rows[0];
  }

  async updateTask(input: UpdateTaskRequest) {
    const { id, version, ...changes } = input;
    const rows = await this.db
      .update(tasks)
      .set({
        ...changes,
        dueDate: toDateString(changes.dueDate),
        version: version + 1,
        updatedAt: new Date()
      })
      .where(and(eq(tasks.id, id), eq(tasks.version, version)))
      .returning();
    if (!rows[0]) throw new AppError('VERSION_CONFLICT', 409);
    return rows[0];
  }

  async moveTask(input: MoveTaskRequest) {
    const rows = await this.db
      .update(tasks)
      .set({ status: input.status, version: input.version + 1, updatedAt: new Date() })
      .where(and(eq(tasks.id, input.id), eq(tasks.version, input.version)))
      .returning();
    if (!rows[0]) throw new AppError('VERSION_CONFLICT', 409);
    return rows[0];
  }
}
