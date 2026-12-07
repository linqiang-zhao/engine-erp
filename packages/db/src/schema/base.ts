import { integer, timestamp, uuid } from 'drizzle-orm/pg-core';

export function primaryId() {
  return uuid('id').primaryKey().defaultRandom();
}

export function businessFields() {
  return {
    version: integer('version').notNull().default(1),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  };
}

export function timestamps() {
  return {
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  };
}

export const projectRef = () => uuid('project_id').notNull();
