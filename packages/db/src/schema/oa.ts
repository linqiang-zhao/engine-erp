import { boolean, index, jsonb, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { FormField } from '@erp/shared';
import { businessFields, primaryId } from './base';
import { users } from './users';

export const formSubmissionStatusEnum = pgEnum('form_submission_status', [
  'pending',
  'approved',
  'rejected',
  'cancelled'
]);

export const formDefinitions = pgTable(
  'form_definitions',
  {
    id: primaryId(),
    key: text('key').notNull().unique(),
    title: text('title').notNull(),
    description: text('description'),
    fields: jsonb('fields').$type<FormField[]>().notNull(),
    active: boolean('active').notNull().default(true),
    ...businessFields()
  },
  (table) => [index('form_definitions_active_created_idx').on(table.active, table.createdAt)]
);

export const formSubmissions = pgTable(
  'form_submissions',
  {
    id: primaryId(),
    formId: uuid('form_id')
      .notNull()
      .references(() => formDefinitions.id, { onDelete: 'cascade' }),
    formKey: text('form_key').notNull(),
    formTitle: text('form_title').notNull(),
    data: jsonb('data').$type<Record<string, string | number | boolean | null>>().notNull(),
    status: formSubmissionStatusEnum('status').notNull().default('pending'),
    submitterId: uuid('submitter_id')
      .notNull()
      .references(() => users.id),
    decidedBy: uuid('decided_by').references(() => users.id),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    decisionComment: text('decision_comment'),
    ...businessFields()
  },
  (table) => [
    index('form_submissions_status_created_idx').on(table.status, table.createdAt),
    index('form_submissions_submitter_status_idx').on(table.submitterId, table.status)
  ]
);

export const formSubmissionHistory = pgTable('form_submission_history', {
  id: primaryId(),
  submissionId: uuid('submission_id')
    .notNull()
    .references(() => formSubmissions.id, { onDelete: 'cascade' }),
  action: text('action').notNull(),
  comment: text('comment'),
  actorId: uuid('actor_id')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});
