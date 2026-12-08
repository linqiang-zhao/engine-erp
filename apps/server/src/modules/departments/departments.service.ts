import { Inject, Injectable } from '@nestjs/common';
import { departments, users } from '@erp/db';
import { asc, eq } from 'drizzle-orm';
import type { CreateDepartmentRequest, DepartmentDto, UpdateDepartmentRequest } from '@erp/shared';
import { AppError } from '../../common/errors/app-error';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';

@Injectable()
export class DepartmentsService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  async list(): Promise<DepartmentDto[]> {
    const rows = await this.db.select().from(departments).orderBy(asc(departments.createdAt));
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      parentId: row.parentId,
      description: row.description,
      createdAt: row.createdAt.toISOString()
    }));
  }

  async create(input: CreateDepartmentRequest): Promise<DepartmentDto> {
    if (input.parentId) await this.assertExists(input.parentId);

    const inserted = await this.db
      .insert(departments)
      .values({
        name: input.name,
        parentId: input.parentId ?? null,
        description: input.description ?? null
      })
      .returning();
    const row = inserted[0]!;
    return {
      id: row.id,
      name: row.name,
      parentId: row.parentId,
      description: row.description,
      createdAt: row.createdAt.toISOString()
    };
  }

  async update(id: string, input: UpdateDepartmentRequest): Promise<DepartmentDto> {
    await this.assertExists(id);
    if (input.parentId) {
      await this.assertExists(input.parentId);
      await this.assertNoCycle(id, input.parentId);
    }
    if (input.name !== undefined || input.parentId !== undefined || input.description !== undefined) {
      const updated = await this.db
        .update(departments)
        .set({
          ...(input.name === undefined ? {} : { name: input.name }),
          ...(input.parentId === undefined ? {} : { parentId: input.parentId }),
          ...(input.description === undefined ? {} : { description: input.description }),
          updatedAt: new Date()
        })
        .where(eq(departments.id, id))
        .returning();
      const row = updated[0]!;
      return {
        id: row.id,
        name: row.name,
        parentId: row.parentId,
        description: row.description,
        createdAt: row.createdAt.toISOString()
      };
    }
    throw new AppError('VALIDATION_ERROR', 400, '没有需要更新的字段');
  }

  async remove(id: string): Promise<{ id: string }> {
    await this.assertExists(id);

    const children = await this.db
      .select({ id: departments.id })
      .from(departments)
      .where(eq(departments.parentId, id))
      .limit(1);
    if (children[0]) {
      throw new AppError('VALIDATION_ERROR', 400, '请先删除或移动该部门下的子部门');
    }

    const members = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.departmentId, id))
      .limit(1);
    if (members[0]) {
      throw new AppError('VALIDATION_ERROR', 400, '该部门下仍有用户，请先调整用户归属');
    }

    await this.db.delete(departments).where(eq(departments.id, id));
    return { id };
  }

  private async assertExists(id: string): Promise<void> {
    const found = await this.db
      .select({ id: departments.id })
      .from(departments)
      .where(eq(departments.id, id))
      .limit(1);
    if (!found[0]) throw new AppError('VALIDATION_ERROR', 400, '部门不存在');
  }

  /** 校验把部门挂到新的父部门下不会形成环 */
  private async assertNoCycle(id: string, newParentId: string): Promise<void> {
    if (id === newParentId) {
      throw new AppError('VALIDATION_ERROR', 400, '上级部门不能选择自身');
    }

    const all = await this.db
      .select({ id: departments.id, parentId: departments.parentId })
      .from(departments);
    const parentById = new Map(all.map((dept) => [dept.id, dept.parentId]));

    let cursor: string | null = newParentId;
    while (cursor) {
      if (cursor === id) {
        throw new AppError('VALIDATION_ERROR', 400, '上级部门不能选择自身或其子部门');
      }
      cursor = parentById.get(cursor) ?? null;
    }
  }
}
