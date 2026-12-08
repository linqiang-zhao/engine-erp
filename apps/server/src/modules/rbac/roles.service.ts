import { Inject, Injectable } from '@nestjs/common';
import { roles } from '@erp/db';
import { asc, eq } from 'drizzle-orm';
import {
  DEFAULT_ROLE_DATA_SCOPES,
  PERMISSION_CATALOG,
  ROLE_PERMISSIONS,
  ROLES,
  isSuperAdmin,
  resolvePermissions,
  type DataScope,
  type Permission,
  type Role,
  type RoleDto
} from '@erp/shared';
import { AppError } from '../../common/errors/app-error';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';

function parsePermissions(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

@Injectable()
export class RolesService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  async list(): Promise<RoleDto[]> {
    const rows = await this.db.select().from(roles).orderBy(asc(roles.createdAt));
    const byName = new Map(rows.map((row) => [row.name, row]));

    return ROLES.map((name) => {
      const row = byName.get(name);
      const stored = parsePermissions(row?.permissions ?? null);
      return {
        name,
        description: row?.description ?? `${name} role`,
        permissions: [...resolvePermissions(name, stored)],
        dataScope: row?.dataScope ?? DEFAULT_ROLE_DATA_SCOPES[name]
      };
    });
  }

  async updatePermissions(name: RoleDto['name'], permissions: string[]): Promise<RoleDto> {
    if (isSuperAdmin(name)) {
      throw new AppError('FORBIDDEN', 403, '超级管理员权限不可修改');
    }
    const valid = new Set<string>(PERMISSION_CATALOG.map((item) => item.code));
    const invalid = permissions.find((item) => !valid.has(item));
    if (invalid) throw new AppError('VALIDATION_ERROR', 400, `未知权限：${invalid}`);

    const normalized: Permission[] = permissions.filter((item): item is Permission => valid.has(item));
    const updated = await this.db
      .update(roles)
      .set({ permissions: JSON.stringify(normalized), updatedAt: new Date() })
      .where(eq(roles.name, name))
      .returning({ name: roles.name, description: roles.description });

    if (!updated[0]) {
      throw new AppError('NOT_FOUND', 404);
    }

    return {
      name,
      description: updated[0].description ?? name,
      permissions: normalized,
      dataScope: await this.getDataScope(name)
    };
  }

  /** 配置角色的数据权限范围 */
  async updateDataScope(name: RoleDto['name'], dataScope: DataScope): Promise<RoleDto> {
    if (isSuperAdmin(name)) {
      throw new AppError('FORBIDDEN', 403, '超级管理员数据范围不可修改');
    }

    const found = await this.db.select().from(roles).where(eq(roles.name, name)).limit(1);
    if (found[0]) {
      await this.db
        .update(roles)
        .set({ dataScope, updatedAt: new Date() })
        .where(eq(roles.name, name));
    } else {
      await this.db.insert(roles).values({
        name,
        description: `${name} role`,
        permissions: JSON.stringify(resolvePermissions(name)),
        dataScope
      });
    }

    return {
      name,
      description: found[0]?.description ?? `${name} role`,
      permissions: [...resolvePermissions(name, parsePermissions(found[0]?.permissions ?? null))],
      dataScope
    };
  }

  private async getDataScope(name: Role): Promise<DataScope> {
    const found = await this.db
      .select({ dataScope: roles.dataScope })
      .from(roles)
      .where(eq(roles.name, name))
      .limit(1);
    return found[0]?.dataScope ?? DEFAULT_ROLE_DATA_SCOPES[name];
  }

  catalog() {
    return PERMISSION_CATALOG;
  }

  defaults() {
    return ROLE_PERMISSIONS;
  }
}
