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

/** 按 parentId 将平铺部门列表组装成树；孤立节点作为根节点展示 */
export function buildDepartmentTree(rows: readonly DepartmentDto[]): DepartmentTreeNode[] {
  const nodes = new Map<string, DepartmentTreeNode>();
  for (const row of rows) nodes.set(row.id, { ...row, children: [] });

  const roots: DepartmentTreeNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent && parent !== node) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}
