import { TASK_PRIORITIES, TASK_STATUSES } from '@erp/shared';
import {
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  uuid
} from 'drizzle-orm/pg-core';
import { businessFields, primaryId, projectRef } from './base';
import { projects } from './projects';
import { users } from './users';

export const taskStatusEnum = pgEnum('task_status', TASK_STATUSES);
export const taskPriorityEnum = pgEnum('task_priority', TASK_PRIORITIES);

export const boards = pgTable('boards', {
  id: primaryId(),
  projectId: projectRef().references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  ...businessFields()
});

export const tasks = pgTable(
  'tasks',
  {
    id: primaryId(),
    projectId: projectRef().references(() => projects.id, { onDelete: 'cascade' }),
    boardId: uuid('board_id').references(() => boards.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    description: text('description'),
    status: taskStatusEnum('status').notNull().default('todo'),
    priority: taskPriorityEnum('priority').notNull().default('medium'),
    assigneeId: uuid('assignee_id').references(() => users.id, { onDelete: 'set null' }),
    dueDate: date('due_date'),
    progress: integer('progress').notNull().default(0),
    ...businessFields()
  },
  (table) => [
    index('tasks_project_status_updated_idx').on(
      table.projectId,
      table.status,
      table.updatedAt
    ),
    index('tasks_project_assignee_status_idx').on(
      table.projectId,
      table.assigneeId,
      table.status
    ),
    index('tasks_project_due_date_idx').on(table.projectId, table.dueDate)
  ]
);
