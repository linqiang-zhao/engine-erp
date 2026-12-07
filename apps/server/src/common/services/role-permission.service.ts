import { Inject, Injectable } from '@nestjs/common';
import { roles } from '@erp/db';
import { eq } from 'drizzle-orm';
import { resolvePermissions, type Permission, type Role } from '@erp/shared';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';

@Injectable()
export class RolePermissionService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  async getPermissions(role: Role): Promise<readonly Permission[]> {
    const found = await this.db.select().from(roles).where(eq(roles.name, role)).limit(1);
    const stored = found[0]?.permissions;
    if (!stored) return resolvePermissions(role);

    try {
      const parsed: unknown = JSON.parse(stored);
      return resolvePermissions(role, Array.isArray(parsed) ? parsed.map(String) : null);
    } catch (error) {
      console.error('角色权限配置解析失败，使用默认权限', error);
      return resolvePermissions(role);
    }
  }
}
