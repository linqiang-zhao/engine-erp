import { index, integer, pgTable, text } from 'drizzle-orm/pg-core';
import { businessFields, primaryId, projectRef } from './base';

export const attachments = pgTable(
  'attachments',
  {
    id: primaryId(),
    projectId: projectRef(),
    fileName: text('file_name').notNull(),
    storagePath: text('storage_path').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    thumbnailPath: text('thumbnail_path'),
    ...businessFields()
  },
  (table) => [index('attachments_project_created_idx').on(table.projectId, table.createdAt)]
);
