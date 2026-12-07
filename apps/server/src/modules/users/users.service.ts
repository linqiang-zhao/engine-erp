import { Inject, Injectable } from '@nestjs/common';
import { users } from '@erp/db';
import * as argon2 from 'argon2';
import { asc, eq, or } from 'drizzle-orm';
import type { CreateUserRequest, Role } from '@erp/shared';
import { AppError } from '../../common/errors/app-error';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';

@Injectable()
export class UsersService {
  constructor(@Inject(DATABASE) private readonly db: InjectedDatabase) {}

  async create(input: CreateUserRequest) {
    const existing = await this.db
      .select({ id: users.id })
      .from(users)
      .where(or(eq(users.email, input.email), eq(users.phone, input.phone)))
      .limit(1);
    if (existing[0]) throw new AppError('EMAIL_EXISTS', 409);

    const initialPassword = 'Erp@123456';
    const passwordHash = await argon2.hash(initialPassword, { type: argon2.argon2id });
    const inserted = await this.db
      .insert(users)
      .values({
        email: input.email,
        phone: input.phone,
        passwordHash,
        displayName: input.displayName,
        role: input.role
      })
      .returning({
        id: users.id,
        email: users.email,
        phone: users.phone,
        displayName: users.displayName,
        role: users.role,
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
        role: users.role,
        mfaEnabled: users.mfaEnabled,
        createdAt: users.createdAt
      })
      .from(users)
      .orderBy(asc(users.createdAt));
  }

  async updateRole(id: string, role: Role) {
    const updated = await this.db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning({ id: users.id, role: users.role });
    if (!updated[0]) throw new AppError('NOT_FOUND', 404);
    return updated[0];
  }
}
