import { z } from 'zod';
import { idSchema, versionSchema } from '../validation/common';

export const TASK_STATUSES = ['todo', 'in_progress', 'review', 'done', 'blocked'] as const;
export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

export const createTaskSchema = z.object({
  projectId: idSchema,
  title: z.string().min(2).max(160),
  description: z.string().max(4000).optional(),
  status: z.enum(TASK_STATUSES).default('todo'),
  priority: z.enum(TASK_PRIORITIES).default('medium'),
  assigneeId: idSchema.optional(),
  dueDate: z.coerce.date().optional(),
  progress: z.number().int().min(0).max(100).default(0)
});

export type CreateTaskRequest = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = createTaskSchema.partial().extend({
  id: idSchema,
  version: versionSchema
});

export type UpdateTaskRequest = z.infer<typeof updateTaskSchema>;

export const moveTaskSchema = z.object({
  id: idSchema,
  version: versionSchema,
  status: z.enum(TASK_STATUSES)
});

export type MoveTaskRequest = z.infer<typeof moveTaskSchema>;

export const taskDtoSchema = createTaskSchema.extend({
  id: idSchema,
  version: versionSchema,
  createdBy: idSchema,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date()
});

export type TaskDto = z.infer<typeof taskDtoSchema>;
