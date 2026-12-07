import { z } from 'zod';

export const idSchema = z.string().uuid('ID 必须为 UUID');

export const versionSchema = z.number().int().nonnegative();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20)
});

export type Pagination = z.infer<typeof paginationSchema>;

export const dateRangeSchema = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional()
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: '开始时间不能晚于结束时间'
  });

export type DateRange = z.infer<typeof dateRangeSchema>;

export const auditFieldsSchema = z.object({
  projectId: idSchema,
  version: versionSchema,
  createdBy: idSchema,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date()
});
