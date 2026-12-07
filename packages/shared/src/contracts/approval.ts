import { z } from 'zod';
import { idSchema, versionSchema } from '../validation/common';

export const APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const;
export const APPROVAL_TYPES = ['purchase', 'change', 'expense', 'leave', 'other'] as const;

export const createApprovalSchema = z.object({
  projectId: idSchema,
  type: z.enum(APPROVAL_TYPES),
  title: z.string().min(2).max(160),
  summary: z.string().max(4000).optional(),
  amount: z.number().nonnegative().optional(),
  dueDate: z.coerce.date().optional()
});

export type CreateApprovalRequest = z.infer<typeof createApprovalSchema>;

export const decideApprovalSchema = z.object({
  id: idSchema,
  version: versionSchema,
  decision: z.enum(['approved', 'rejected']),
  comment: z.string().max(1000).optional()
});

export type DecideApprovalRequest = z.infer<typeof decideApprovalSchema>;

export const approvalDtoSchema = createApprovalSchema.extend({
  id: idSchema,
  status: z.enum(APPROVAL_STATUSES),
  requesterId: idSchema,
  decidedBy: idSchema.optional(),
  decidedAt: z.coerce.date().optional(),
  decisionComment: z.string().optional(),
  version: versionSchema,
  createdBy: idSchema,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date()
});

export type ApprovalDto = z.infer<typeof approvalDtoSchema>;
