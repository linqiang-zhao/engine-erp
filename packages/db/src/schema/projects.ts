import { PROJECT_STATUSES } from '@erp/shared';
import { date, pgEnum, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { businessFields, primaryId } from './base';

export const projectStatusEnum = pgEnum('project_status', PROJECT_STATUSES);

export const projects = pgTable(
  'projects',
  {
    id: primaryId(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    status: projectStatusEnum('status').notNull().default('planning'),
    startDate: date('start_date'),
    endDate: date('end_date'),
    ...businessFields()
  },
  (table) => [uniqueIndex('projects_code_unique').on(table.code)]
);
