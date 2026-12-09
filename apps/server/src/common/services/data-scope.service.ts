import { Inject, Injectable } from '@nestjs/common';
import { departments, roles, users } from '@erp/db';
import { resolveDataScope, type DataScope } from '@erp/shared';
import { eq, inArray, sql, type Column, type SQL } from 'drizzle-orm';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

export interface DataScopeContext {
  scope: DataScope;
  /** 用户当前所属部门，未分配时为 null */
  departmentId: string | null;
}

/**
 * 数据权限解析：按角色配置的数据范围（个人 / 当前部门 / 部门及以下 / 全部数据），
 * 将范围换算成当前用户可见的用户 ID 集合，供各业务模块过滤数据。
 */
@Injectable()
export class DataScopeService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  async getContext(user: RequestUser): Promise<DataScopeContext> {
    const userRows = await this.db
      .select({ departmentId: users.departmentId, dataScope: users.dataScope })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);

    const roleRows = await this.db
      .select({ dataScope: roles.dataScope })
      .from(roles)
      .where(eq(roles.name, user.role))
      .limit(1);

    return {
      scope: resolveDataScope(user.role, userRows[0]?.dataScope, roleRows[0]?.dataScope),
      departmentId: userRows[0]?.departmentId ?? null
    };
  }

  /**
   * 返回当前用户可见数据的用户 ID 集合。
   * 返回 null 表示不限制（全部数据）；空数组表示看不到任何人的数据（含自己）。
   */
  async visibleUserIds(user: RequestUser): Promise<string[] | null> {
    const { scope, departmentId } = await this.getContext(user);
    if (scope === 'ALL') return null;
    if (scope === 'SELF' || !departmentId) return [user.id];

    const deptIds =
      scope === 'CURRENT_DEPT'
        ? [departmentId]
        : await this.subtreeIds(departmentId);

    const rows = await this.db
      .select({ id: users.id })
      .from(users)
      .where(inArray(users.departmentId, deptIds));
    return rows.map((row) => row.id);
  }

  /** 由可见用户 ID 集合生成查询条件：null 表示不过滤 */
  scopeCondition(column: Column, userIds: string[] | null): SQL | undefined {
    if (userIds === null) return undefined;
    return userIds.length ? inArray(column, userIds) : sql`false`;
  }

  /** 计算部门及其全部子孙部门的 ID */
  private async subtreeIds(rootId: string): Promise<string[]> {
    const all = await this.db
      .select({ id: departments.id, parentId: departments.parentId })
      .from(departments);

    const children = new Map<string, string[]>();
    for (const dept of all) {
      if (!dept.parentId) continue;
      const list = children.get(dept.parentId) ?? [];
      list.push(dept.id);
      children.set(dept.parentId, list);
    }

    const result: string[] = [];
    const stack = [rootId];
    while (stack.length) {
      const id = stack.pop()!;
      result.push(id);
      for (const child of children.get(id) ?? []) stack.push(child);
    }
    return result;
  }
}
