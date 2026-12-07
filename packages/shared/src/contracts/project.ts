import { z } from 'zod';
import { idSchema, versionSchema } from '../validation/common';

export const PROJECT_STATUSES = ['planning', 'active', 'on_hold', 'completed', 'cancelled'] as const;

export const createProjectSchema = z.object({
  name: z.string().min(2).max(120),
  code: z.string().min(2).max(32).regex(/^[A-Za-z0-9-_]+$/),
  description: z.string().max(2000).optional(),
  status: z.enum(PROJECT_STATUSES).default('planning'),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional()
});

export type CreateProjectRequest = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial().extend({
  id: idSchema,
  version: versionSchema
});

export type UpdateProjectRequest = z.infer<typeof updateProjectSchema>;

export const projectDtoSchema = createProjectSchema.extend({
  id: idSchema,
  version: versionSchema,
  createdBy: idSchema,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date()
});

export type ProjectDto = z.infer<typeof projectDtoSchema>;
