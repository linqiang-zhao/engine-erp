import { date, index, pgEnum, pgTable, text } from 'drizzle-orm/pg-core';
import { businessFields, primaryId, projectRef } from './base';

export const inspectionStatusEnum = pgEnum('inspection_status', [
  'scheduled',
  'completed',
  'issue_found',
  'cancelled'
]);

export const inspections = pgTable(
  'inspections',
  {
    id: primaryId(),
    projectId: projectRef(),
    title: text('title').notNull(),
    location: text('location'),
    description: text('description'),
    status: inspectionStatusEnum('status').notNull().default('scheduled'),
    inspectedAt: date('inspected_at'),
    ...businessFields()
  },
  (table) => [index('inspections_project_status_idx').on(table.projectId, table.status)]
);
