import { Inject, Injectable } from '@nestjs/common';
import { departments, roles, users } from '@erp/db';
import * as argon2 from 'argon2';
import { and, asc, eq, ne, or } from 'drizzle-orm';
import { ROLES, resolveDataScope, type CreateUserRequest, type Role, type UpdateUserRequest } from '@erp/shared';
import { AppError } from '../../common/errors/app-error';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

@Injectable()
export class UsersService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  private async assertEditable(id: string, actor: RequestUser) {
    const found = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    const target = found[0];
    if (!target) throw new AppError('NOT_FOUND', 404);
    if (target.role === 'super_admin' && actor.role !== 'super_admin') {
      throw new AppError('FORBIDDEN', 403, '只有超级管理员可以修改超级管理员账号');
    }
    return target;
  }

  private async ensureUnique(email?: string, phone?: string, excludeId?: string): Promise<void> {
    const conditions = [];
    if (email) conditions.push(eq(users.email, email));
    if (phone) conditions.push(eq(users.phone, phone));
    if (!conditions.length) return;

    const found = await this.db
      .select({ id: users.id })
      .from(users)
      .where(and(or(...conditions), excludeId ? ne(users.id, excludeId) : undefined))
      .limit(1);
    if (found[0]) throw new AppError('EMAIL_EXISTS', 409);
  }

  private async assertRole(role: Role): Promise<void> {
    if ((ROLES as readonly string[]).includes(role)) return;
    const found = await this.db
      .select({ name: roles.name })
      .from(roles)
      .where(eq(roles.name, role))
      .limit(1);
    if (!found[0]) throw new AppError('VALIDATION_ERROR', 400, `未知角色：${role}`);
  }

  async create(input: CreateUserRequest, actor: RequestUser) {
    if (input.role === 'super_admin' && actor.role !== 'super_admin') {
      throw new AppError('FORBIDDEN', 403, '只有超级管理员可以创建超级管理员账号');
    }
    await this.assertRole(input.role);
    await this.ensureUnique(input.email, input.phone);
    if (input.departmentId) await this.assertDepartment(input.departmentId);

    const initialPassword = 'Erp@123456';
    const passwordHash = await argon2.hash(initialPassword, { type: argon2.argon2id });
    const inserted = await this.db
      .insert(users)
      .values({
        email: input.email,
        phone: input.phone,
        passwordHash,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl ?? null,
        role: input.role,
        dataScope: resolveDataScope(input.role, input.dataScope),
        departmentId: input.departmentId ?? null,
        active: true
      })
      .returning({
        id: users.id,
        email: users.email,
        phone: users.phone,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        role: users.role,
        dataScope: users.dataScope,
        departmentId: users.departmentId,
        active: users.active,
        createdAt: users.createdAt
      });
    return { ...inserted[0], initialPassword };
  }

  async list() {
    return this.db
      .select({
        id: users.id,
        email: users.email,
        phone: users.phone,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        role: users.role,
        dataScope: users.dataScope,
        departmentId: users.departmentId,
        departmentName: departments.name,
        active: users.active,
        mfaEnabled: users.mfaEnabled,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt
      })
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .orderBy(asc(users.createdAt));
  }

  async update(id: string, input: UpdateUserRequest, actor: RequestUser) {
    const target = await this.assertEditable(id, actor);
    if (input.role === 'super_admin' && actor.role !== 'super_admin') {
      throw new AppError('FORBIDDEN', 403, '只有超级管理员可以设置超级管理员角色');
    }
    if (input.role) await this.assertRole(input.role);
    if (target.id === actor.id && input.active === false) {
      throw new AppError('FORBIDDEN', 403, '不能停用当前登录账号');
    }
    if (input.departmentId) await this.assertDepartment(input.departmentId);
    await this.ensureUnique(input.email, input.phone, id);

    const nextRole = input.role ?? target.role;
    const dataScope = resolveDataScope(nextRole, input.dataScope ?? target.dataScope);
    const updated = await this.db
      .update(users)
      .set({ ...input, role: nextRole, dataScope, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        email: users.email,
        phone: users.phone,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        role: users.role,
        dataScope: users.dataScope,
        departmentId: users.departmentId,
        active: users.active,
        mfaEnabled: users.mfaEnabled,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt
      });
    if (!updated[0]) throw new AppError('NOT_FOUND', 404);
    return updated[0];
  }

  /** 用户自行选择所属部门 */
  async updateMyDepartment(id: string, departmentId: string | null) {
    if (departmentId) await this.assertDepartment(departmentId);
    const updated = await this.db
      .update(users)
      .set({ departmentId, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning({ id: users.id, departmentId: users.departmentId });
    if (!updated[0]) throw new AppError('NOT_FOUND', 404);
    return updated[0];
  }

  private async assertDepartment(departmentId: string) {
    const found = await this.db
      .select({ id: departments.id })
      .from(departments)
      .where(eq(departments.id, departmentId))
      .limit(1);
    if (!found[0]) throw new AppError('VALIDATION_ERROR', 400, '所选部门不存在');
  }

  async setActive(id: string, active: boolean, actor: RequestUser) {
    return this.update(id, { active }, actor);
  }

  async updateRole(id: string, role: Role, actor: RequestUser) {
    return this.update(id, { role }, actor);
  }

  async resetPassword(id: string, actor: RequestUser) {
    const target = await this.assertEditable(id, actor);
    const initialPassword = 'Erp@123456';
    const passwordHash = await argon2.hash(initialPassword, { type: argon2.argon2id });
    const updated = await this.db
      .update(users)
      .set({
        passwordHash,
        failedAttempts: 0,
        lockedUntil: null,
        version: target.version + 1,
        updatedAt: new Date()
      })
      .where(eq(users.id, id))
      .returning({ id: users.id });
    if (!updated[0]) throw new AppError('NOT_FOUND', 404);
    return { id, initialPassword };
  }
}
