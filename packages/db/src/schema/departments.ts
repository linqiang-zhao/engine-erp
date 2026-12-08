import { pgTable, text, timestamp, uuid, type AnyPgColumn } from 'drizzle-orm/pg-core';
import { timestamps, primaryId } from './base';

export const departments = pgTable('departments', {
  id: primaryId(),
  name: text('name').notNull(),
  parentId: uuid('parent_id').references((): AnyPgColumn => departments.id, {
    onDelete: 'set null'
  }),
  description: text('description'),
  ...timestamps()
});
