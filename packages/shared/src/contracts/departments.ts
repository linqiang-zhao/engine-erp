import { z } from 'zod';

export const createDepartmentSchema = z.object({
  name: z.string().min(1).max(50),
  parentId: z.string().uuid().nullable().optional(),
  description: z.string().max(200).nullable().optional()
});

export type CreateDepartmentRequest = z.infer<typeof createDepartmentSchema>;

export const updateDepartmentSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  parentId: z.string().uuid().nullable().optional(),
  description: z.string().max(200).nullable().optional()
});

export type UpdateDepartmentRequest = z.infer<typeof updateDepartmentSchema>;

export const departmentDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  parentId: z.string().uuid().nullable(),
  description: z.string().nullable(),
  createdAt: z.string()
});

export type DepartmentDto = z.infer<typeof departmentDtoSchema>;

/** 前端树形展示用的部门节点 */
export interface DepartmentTreeNode extends DepartmentDto {
  children: DepartmentTreeNode[];
}
