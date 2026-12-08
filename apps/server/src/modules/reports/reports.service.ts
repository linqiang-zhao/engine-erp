import { Inject, Injectable } from '@nestjs/common';
import { approvals, projects, reportDailyStats, tasks, users } from '@erp/db';
import { and, count, desc, eq, gte, lte, sql } from 'drizzle-orm';
import type { ReportFilter, ReportSummary } from '@erp/shared';
import { DataScopeService } from '../../common/services/data-scope.service';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

@Injectable()
export class ReportsService {
  constructor(
    @Inject(DATABASE) private readonly db: InjectedDatabase,
    private readonly dataScope: DataScopeService
  ) {}

  async summary(user: RequestUser, filter: ReportFilter): Promise<ReportSummary> {
    const visibleIds = await this.dataScope.visibleUserIds(user);
    const taskFilters = this.taskConditions(filter, visibleIds);
    const projectFilters = this.projectConditions(filter, visibleIds);
    const viewFilters = this.viewConditions(filter);

    const trendRows = await this.db
      .select()
      .from(reportDailyStats)
      .where(viewFilters.length ? and(...viewFilters) : undefined)
      .orderBy(reportDailyStats.statDate);

    const statusRows = await this.db
      .select({ status: tasks.status, count: count() })
      .from(tasks)
      .where(taskFilters.length ? and(...taskFilters) : undefined)
      .groupBy(tasks.status);

    const projectRows = await this.db
      .select({
        total: count(),
        active: sql<number>`count(*) filter (where ${projects.status} = 'active')::int`,
        completed: sql<number>`count(*) filter (where ${projects.status} = 'completed')::int`
      })
      .from(projects)
      .where(projectFilters.length ? and(...projectFilters) : undefined);

    const pendingConditions = [eq(approvals.status, 'pending')];
    const approvalScopeCondition = this.dataScope.scopeCondition(approvals.requesterId, visibleIds);
    if (approvalScopeCondition) pendingConditions.push(approvalScopeCondition);
    const pendingRows = await this.db
      .select({ total: count() })
      .from(approvals)
      .where(and(...pendingConditions));

    const detailRows = await this.db
      .select({
        id: tasks.id,
        projectName: projects.name,
        taskTitle: tasks.title,
        status: tasks.status,
        ownerName: users.displayName,
        updatedAt: tasks.updatedAt
      })
      .from(tasks)
      .innerJoin(projects, eq(tasks.projectId, projects.id))
      .leftJoin(users, eq(tasks.assigneeId, users.id))
      .where(taskFilters.length ? and(...taskFilters) : undefined)
      .orderBy(desc(tasks.updatedAt))
      .limit(filter.pageSize)
      .offset((filter.page - 1) * filter.pageSize);

    const totalRows = await this.db
      .select({ total: count() })
      .from(tasks)
      .where(taskFilters.length ? and(...taskFilters) : undefined);

    const projectMetrics = projectRows[0];
    const total = totalRows[0]?.total ?? 0;

    return {
      metrics: [
        { key: 'projects', label: '项目总数', value: projectMetrics?.total ?? 0 },
        { key: 'active', label: '进行中项目', value: projectMetrics?.active ?? 0 },
        { key: 'pending', label: '待审批', value: pendingRows[0]?.total ?? 0 },
        { key: 'completed', label: '已完成项目', value: projectMetrics?.completed ?? 0 }
      ],
      trend: trendRows.map((row) => ({
        date: String(row.statDate).slice(0, 10),
        value: row.taskCount + row.approvalCount
      })),
      statusDistribution: statusRows.map((row) => ({ status: row.status, count: row.count })),
      details: detailRows.map((row) => ({ ...row, ownerName: row.ownerName ?? undefined })),
      total
    };
  }

  async exportCsv(user: RequestUser, filter: ReportFilter): Promise<string> {
    const summary = await this.summary(user, { ...filter, page: 1, pageSize: 200 });
    const header = '任务ID,项目,任务,状态,负责人,更新时间';
    const rows = summary.details.map((item) =>
      [
        item.id,
        item.projectName,
        item.taskTitle,
        item.status,
        item.ownerName ?? '',
        item.updatedAt.toISOString()
      ]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(',')
    );
    return [header, ...rows].join('\n');
  }

  private taskConditions(filter: ReportFilter, visibleUserIds: string[] | null) {
    const conditions = [];
    const scopeCondition = this.dataScope.scopeCondition(tasks.createdBy, visibleUserIds);
    if (scopeCondition) conditions.push(scopeCondition);
    if (filter.projectId) conditions.push(eq(tasks.projectId, filter.projectId));
    if (filter.taskStatus) conditions.push(eq(tasks.status, filter.taskStatus));
    if (filter.ownerId) conditions.push(eq(tasks.assigneeId, filter.ownerId));
    if (filter.from) conditions.push(gte(tasks.updatedAt, filter.from));
    if (filter.to) conditions.push(lte(tasks.updatedAt, filter.to));
    return conditions;
  }

  private projectConditions(filter: ReportFilter, visibleUserIds: string[] | null) {
    const conditions = [];
    const scopeCondition = this.dataScope.scopeCondition(projects.createdBy, visibleUserIds);
    if (scopeCondition) conditions.push(scopeCondition);
    if (filter.projectId) conditions.push(eq(projects.id, filter.projectId));
    if (filter.projectStatus) conditions.push(eq(projects.status, filter.projectStatus));
    if (filter.from) conditions.push(gte(projects.createdAt, filter.from));
    if (filter.to) conditions.push(lte(projects.createdAt, filter.to));
    return conditions;
  }

  private viewConditions(filter: ReportFilter) {
    const conditions = [];
    if (filter.projectId) conditions.push(eq(reportDailyStats.projectId, filter.projectId));
    if (filter.from) conditions.push(gte(reportDailyStats.statDate, filter.from.toISOString().slice(0, 10)));
    if (filter.to) conditions.push(lte(reportDailyStats.statDate, filter.to.toISOString().slice(0, 10)));
    return conditions;
  }
}
