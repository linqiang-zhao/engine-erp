import { APPROVAL_STATUSES, APPROVAL_TYPES } from '@erp/shared';
import {
  date,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid
} from 'drizzle-orm/pg-core';
import { businessFields, primaryId, projectRef } from './base';
import { projects } from './projects';
import { users } from './users';

export const approvalStatusEnum = pgEnum('approval_status', APPROVAL_STATUSES);
export const approvalTypeEnum = pgEnum('approval_type', APPROVAL_TYPES);

export const approvals = pgTable(
  'approvals',
  {
    id: primaryId(),
    projectId: projectRef().references(() => projects.id, { onDelete: 'cascade' }),
    type: approvalTypeEnum('type').notNull(),
    title: text('title').notNull(),
    summary: text('summary'),
    amount: numeric('amount', { precision: 14, scale: 2 }),
    status: approvalStatusEnum('status').notNull().default('pending'),
    requesterId: uuid('requester_id')
      .notNull()
      .references(() => users.id),
    decidedBy: uuid('decided_by').references(() => users.id),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    decisionComment: text('decision_comment'),
    dueDate: date('due_date'),
    ...businessFields()
  },
  (table) => [
    index('approvals_project_status_created_idx').on(
      table.projectId,
      table.status,
      table.createdAt
    ),
    index('approvals_requester_status_idx').on(table.requesterId, table.status)
  ]
);

export const approvalHistory = pgTable('approval_history', {
  id: primaryId(),
  approvalId: uuid('approval_id')
    .notNull()
    .references(() => approvals.id, { onDelete: 'cascade' }),
  action: text('action').notNull(),
  comment: text('comment'),
  actorId: uuid('actor_id')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});
