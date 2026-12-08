import { Inject, Injectable } from '@nestjs/common';
import { projects } from '@erp/db';
import { and, desc, eq } from 'drizzle-orm';
import type { CreateProjectRequest, UpdateProjectRequest } from '@erp/shared';
import { DataScopeService } from '../../common/services/data-scope.service';
import { AppError } from '../../common/errors/app-error';
import { toDateString } from '../../common/utils/date';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

@Injectable()
export class ProjectsService {
  constructor(
    @Inject(DATABASE) private readonly db: InjectedDatabase,
    private readonly dataScope: DataScopeService
  ) {}

  async list(user: RequestUser, projectId?: string) {
    const visibleIds = await this.dataScope.visibleUserIds(user);
    const conditions = [];
    const scopeCondition = this.dataScope.scopeCondition(projects.createdBy, visibleIds);
    if (scopeCondition) conditions.push(scopeCondition);
    if (projectId) conditions.push(eq(projects.id, projectId));

    const query = this.db.select().from(projects).$dynamic();
    if (conditions.length) query.where(and(...conditions));
    return query.orderBy(desc(projects.updatedAt));
  }

  async findOne(id: string) {
    const rows = await this.db.select().from(projects).where(eq(projects.id, id)).limit(1);
    if (!rows[0]) throw new AppError('NOT_FOUND', 404);
    return rows[0];
  }

  async create(input: CreateProjectRequest, user: RequestUser) {
    const rows = await this.db
      .insert(projects)
      .values({
        ...input,
        startDate: toDateString(input.startDate),
        endDate: toDateString(input.endDate),
        createdBy: user.id
      })
      .returning();
    return rows[0];
  }

  async update(input: UpdateProjectRequest, user: RequestUser) {
    const { id, version, ...changes } = input;
    const rows = await this.db
      .update(projects)
      .set({
        ...changes,
        startDate: toDateString(changes.startDate),
        endDate: toDateString(changes.endDate),
        version: version + 1,
        updatedAt: new Date()
      })
      .where(and(eq(projects.id, id), eq(projects.version, version)))
      .returning();
    if (!rows[0]) throw new AppError('VERSION_CONFLICT', 409);
    return rows[0];
  }

  async remove(id: string, version: number) {
    const rows = await this.db
      .delete(projects)
      .where(and(eq(projects.id, id), eq(projects.version, version)))
      .returning({ id: projects.id });
    if (!rows[0]) throw new AppError('VERSION_CONFLICT', 409);
    return { id };
  }
}
