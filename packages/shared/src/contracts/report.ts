import { z } from 'zod';
import { idSchema, paginationSchema } from '../validation/common';
import { PROJECT_STATUSES } from './project';
import { TASK_STATUSES } from './board';

export const reportFilterSchema = paginationSchema.extend({
  projectId: idSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  projectStatus: z.enum(PROJECT_STATUSES).optional(),
  taskStatus: z.enum(TASK_STATUSES).optional(),
  ownerId: idSchema.optional()
});

export type ReportFilter = z.infer<typeof reportFilterSchema>;

export const metricDtoSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.number(),
  unit: z.string().optional(),
  trend: z.number().optional()
});

export type MetricDto = z.infer<typeof metricDtoSchema>;

export const trendPointSchema = z.object({
  date: z.string(),
  value: z.number()
});

export type TrendPoint = z.infer<typeof trendPointSchema>;

export const statusSliceSchema = z.object({
  status: z.string(),
  count: z.number().int().nonnegative()
});

export type StatusSlice = z.infer<typeof statusSliceSchema>;

export const reportDetailSchema = z.object({
  id: idSchema,
  projectName: z.string(),
  taskTitle: z.string(),
  status: z.string(),
  ownerName: z.string().optional(),
  updatedAt: z.coerce.date()
});

export type ReportDetail = z.infer<typeof reportDetailSchema>;

export const reportSummarySchema = z.object({
  metrics: z.array(metricDtoSchema),
  trend: z.array(trendPointSchema),
  statusDistribution: z.array(statusSliceSchema),
  details: z.array(reportDetailSchema),
  total: z.number().int().nonnegative()
});

export type ReportSummary = z.infer<typeof reportSummarySchema>;
