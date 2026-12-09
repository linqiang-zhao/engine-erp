import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid
} from 'drizzle-orm/pg-core';
import { primaryId, timestamps } from './base';
import { departments } from './departments';

export const dataScopeEnum = pgEnum('data_scope', ['SELF', 'CURRENT_DEPT', 'DEPT_AND_BELOW', 'ALL']);

export const users = pgTable('users', {
  id: primaryId(),
  email: text('email').notNull().unique(),
  phone: text('phone').unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  role: text('role').notNull().default('member'),
  dataScope: dataScopeEnum('data_scope').notNull().default('SELF'),
  departmentId: uuid('department_id').references(() => departments.id, { onDelete: 'set null' }),
  active: boolean('active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  mfaSecret: text('mfa_secret'),
  mfaEnabled: boolean('mfa_enabled').notNull().default(false),
  failedAttempts: integer('failed_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  version: integer('version').notNull().default(1),
  ...timestamps()
});

export const roles = pgTable('roles', {
  id: primaryId(),
  name: text('name').notNull().unique(),
  description: text('description'),
  permissions: text('permissions').notNull().default('[]'),
  dataScope: dataScopeEnum('data_scope').notNull().default('SELF'),
  ...timestamps()
});

export const sessions = pgTable('sessions', {
  id: primaryId(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  refreshTokenHash: text('refresh_token_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});
