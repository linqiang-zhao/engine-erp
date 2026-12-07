import { sql } from 'drizzle-orm';
import { date, integer, pgView, uuid } from 'drizzle-orm/pg-core';

export const reportDailyStats = pgView('report_daily_stats', {
  projectId: uuid('project_id').notNull(),
  statDate: date('stat_date').notNull(),
  taskCount: integer('task_count').notNull(),
  completedCount: integer('completed_count').notNull(),
  approvalCount: integer('approval_count').notNull(),
  pendingApprovalCount: integer('pending_approval_count').notNull()
}).as(sql`
  select
    stats.project_id,
    stats.stat_date,
    sum(stats.task_count)::int as task_count,
    sum(stats.completed_count)::int as completed_count,
    sum(stats.approval_count)::int as approval_count,
    sum(stats.pending_approval_count)::int as pending_approval_count
  from (
    select
      t.project_id,
      t.updated_at::date as stat_date,
      count(*)::int as task_count,
      count(*) filter (where t.status = 'done')::int as completed_count,
      0::int as approval_count,
      0::int as pending_approval_count
    from tasks t
    group by t.project_id, t.updated_at::date
    union all
    select
      a.project_id,
      a.created_at::date as stat_date,
      0::int as task_count,
      0::int as completed_count,
      count(*)::int as approval_count,
      count(*) filter (where a.status = 'pending')::int as pending_approval_count
    from approvals a
    group by a.project_id, a.created_at::date
  ) stats
  group by stats.project_id, stats.stat_date
`);
