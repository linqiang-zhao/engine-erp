import { Inject, Injectable } from '@nestjs/common';
import { roles } from '@erp/db';
import { asc, eq } from 'drizzle-orm';
import {
  PERMISSION_CATALOG,
  ROLE_PERMISSIONS,
  ROLES,
  isSuperAdmin,
  resolvePermissions,
  type Permission,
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
        permissions: [...resolvePermissions(name, stored)]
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
      permissions: normalized
    };
  }

  catalog() {
    return PERMISSION_CATALOG;
  }

  defaults() {
    return ROLE_PERMISSIONS;
  }
}
