import { Inject, Injectable } from '@nestjs/common';
import { roles } from '@erp/db';
import { asc, eq } from 'drizzle-orm';
import {
  DEFAULT_ROLE_DATA_SCOPES,
  PERMISSION_CATALOG,
  ROLE_PERMISSIONS,
  ROLES,
  hasFullPermissions,
  resolvePermissions,
  type BuiltInRole,
  type CreateRoleRequest,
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

function normalizePermissions(permissions: string[]): Permission[] {
  const valid = new Set<string>(PERMISSION_CATALOG.map((item) => item.code));
  const invalid = permissions.find((item) => !valid.has(item));
  if (invalid) throw new AppError('VALIDATION_ERROR', 400, `未知权限：${invalid}`);
  return permissions.filter((item): item is Permission => valid.has(item));
}

@Injectable()
export class RolesService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  async list(): Promise<RoleDto[]> {
    const rows = await this.db.select().from(roles).orderBy(asc(roles.createdAt));
    const byName = new Map(rows.map((row) => [row.name, row]));
    const names = [...new Set<string>([...ROLES, ...rows.map((row) => row.name)])];

    return names.map((name) => {
      const row = byName.get(name);
      const stored = parsePermissions(row?.permissions ?? null);
      return {
        name,
        description: row?.description ?? `${name} role`,
        permissions: [...resolvePermissions(name, stored)],
        dataScope: hasFullPermissions(name)
          ? DEFAULT_ROLE_DATA_SCOPES[name as BuiltInRole]
          : row?.dataScope ?? DEFAULT_ROLE_DATA_SCOPES[name as BuiltInRole] ?? 'SELF'
      };
    });
  }

  async createRole(input: CreateRoleRequest): Promise<RoleDto> {
    if ((ROLES as readonly string[]).includes(input.name)) {
      throw new AppError('VALIDATION_ERROR', 409, '内置角色不可重复创建');
    }
    const existing = await this.db
      .select({ name: roles.name })
      .from(roles)
      .where(eq(roles.name, input.name))
      .limit(1);
    if (existing[0]) throw new AppError('VALIDATION_ERROR', 409, '角色名已存在');

    const permissions = normalizePermissions(input.permissions);
    const description = input.description?.trim() || input.name;
    const inserted = await this.db
      .insert(roles)
      .values({
        name: input.name,
        description,
        permissions: JSON.stringify(permissions),
        dataScope: input.dataScope
      })
      .returning({ name: roles.name, description: roles.description, dataScope: roles.dataScope });

    const row = inserted[0];
    return {
      name: row.name,
      description: row.description ?? description,
      permissions,
      dataScope: row.dataScope
    };
  }

  async updatePermissions(name: RoleDto['name'], permissions: string[]): Promise<RoleDto> {
    if (hasFullPermissions(name)) {
      throw new AppError('FORBIDDEN', 403, '超级管理员与系统管理员权限不可修改');
    }
    const found = await this.db
      .select({ description: roles.description })
      .from(roles)
      .where(eq(roles.name, name))
      .limit(1);
    if (!found[0]) throw new AppError('NOT_FOUND', 404, '角色不存在');

    const normalized = normalizePermissions(permissions);
    await this.db
      .update(roles)
      .set({ permissions: JSON.stringify(normalized), updatedAt: new Date() })
      .where(eq(roles.name, name));

    return {
      name,
      description: found[0].description ?? name,
      permissions: normalized,
      dataScope: await this.getDataScope(name)
    };
  }

  /** 配置角色的数据权限范围 */
  async updateDataScope(name: RoleDto['name'], dataScope: DataScope): Promise<RoleDto> {
    if (hasFullPermissions(name)) {
      throw new AppError('FORBIDDEN', 403, '超级管理员与系统管理员数据范围不可修改');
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
    if (hasFullPermissions(name)) return DEFAULT_ROLE_DATA_SCOPES[name as BuiltInRole];
    const found = await this.db
      .select({ dataScope: roles.dataScope })
      .from(roles)
      .where(eq(roles.name, name))
      .limit(1);
    return found[0]?.dataScope ?? DEFAULT_ROLE_DATA_SCOPES[name as BuiltInRole] ?? 'SELF';
  }

  catalog() {
    return PERMISSION_CATALOG;
  }

  defaults() {
    return ROLE_PERMISSIONS;
  }
}
