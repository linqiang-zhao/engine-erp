import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { sessions, users, departments } from '@erp/db';
import { and, eq, gt, or } from 'drizzle-orm';
import * as argon2 from 'argon2';
import { generateSecret, generateURI, verify } from 'otplib';
import type {
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  MeResponse,
  MfaChallenge,
  MfaEnableRequest,
  MfaVerifyRequest,
  RefreshTokenRequest,
  RegisterRequest,
  SessionUser
} from '@erp/shared';
import { RolePermissionService } from '../../common/services/role-permission.service';
import { AppError } from '../../common/errors/app-error';
import type { InjectedDatabase } from '../../database/database.module';
import { DATABASE } from '../../database/database.module';
import type { RequestUser } from '../../types/request-user.interface';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function ttlSeconds(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) return fallback;
  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return amount * (multipliers[unit] ?? 1);
}

function resolveAccount(input: { account?: string; email?: string; phone?: string }): string {
  return input.account || input.email || input.phone || '';
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE) private readonly db: InjectedDatabase,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly rolePermissions: RolePermissionService
  ) {}

  async register(input: RegisterRequest): Promise<LoginResponse> {
    const account = resolveAccount(input);
    const phone = input.phone ?? (/^1[3-9]\d{9}$/.test(account) ? account : null);
    const email = input.email ?? `${account}@erp.local`;
    const existing = await this.db
      .select({ id: users.id })
      .from(users)
      .where(or(eq(users.email, email), phone ? eq(users.phone, phone) : undefined))
      .limit(1);
    if (existing[0]) throw new AppError('EMAIL_EXISTS', 409);

    const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
    const inserted = await this.db
      .insert(users)
      .values({
        email,
        phone,
        passwordHash,
        displayName: input.displayName,
        role: 'viewer'
      })
      .returning();
    const user = inserted[0];
    if (!user) throw new AppError('INTERNAL_ERROR', 500);
    return this.issueTokens(user);
  }

  async login(input: LoginRequest): Promise<LoginResponse | MfaChallenge> {
    const account = resolveAccount(input);
    const found = await this.db
      .select()
      .from(users)
      .where(or(eq(users.email, account), eq(users.phone, account)))
      .limit(1);
    const user = found[0];
    const now = new Date();

    if (
      user?.lockedUntil &&
      user.lockedUntil > now &&
      !(await argon2.verify(user.passwordHash, input.password))
    ) {
      throw new AppError('ACCOUNT_LOCKED', 423);
    }

    if (!user || !(await argon2.verify(user.passwordHash, input.password))) {
      if (user) {
        await this.db
          .update(users)
          .set({
            failedAttempts: user.failedAttempts + 1,
            lockedUntil:
              user.failedAttempts + 1 >= this.config.get<number>('security.loginMaxAttempts')!
                ? new Date(Date.now() + this.config.get<number>('security.loginLockMinutes')! * 60_000)
                : null,
            updatedAt: now
          })
          .where(eq(users.id, user.id));
      }
      throw new AppError('UNAUTHORIZED', 401);
    }

    if (!user.active) throw new AppError('ACCOUNT_DISABLED', 403);

    await this.db
      .update(users)
      .set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: now, updatedAt: now })
      .where(eq(users.id, user.id));

    if (user.mfaEnabled) {
      const challengeToken = await this.jwt.signAsync(
        { sub: user.id, purpose: 'mfa' },
        {
          secret: this.config.get<string>('jwt.refreshSecret'),
          expiresIn: 300
        }
      );
      return { mfaRequired: true, challengeToken };
    }

    return this.issueTokens(user);
  }

  async verifyMfa(input: MfaVerifyRequest): Promise<LoginResponse> {
    const payload = await this.jwt.verifyAsync<{ sub: string; purpose: string }>(
      input.challengeToken,
      { secret: this.config.get<string>('jwt.refreshSecret') }
    );
    if (payload.purpose !== 'mfa') throw new AppError('MFA_INVALID', 400);

    const found = await this.db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
    const user = found[0];
    if (!user?.mfaSecret) throw new AppError('MFA_INVALID', 400);
    const result = await verify({ secret: user.mfaSecret, token: input.code, epochTolerance: 30 });
    if (!result.valid) throw new AppError('MFA_INVALID', 400);

    return this.issueTokens(user);
  }

  async refresh(input: RefreshTokenRequest): Promise<LoginResponse> {
    const hash = hashToken(input.refreshToken);
    const found = await this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.refreshTokenHash, hash), gt(sessions.expiresAt, new Date())))
      .limit(1);
    const session = found[0];
    if (!session) throw new AppError('TOKEN_EXPIRED', 401);

    const userFound = await this.db.select().from(users).where(eq(users.id, session.userId)).limit(1);
    const user = userFound[0];
    if (!user) throw new AppError('UNAUTHORIZED', 401);

    await this.db.delete(sessions).where(eq(sessions.id, session.id));
    return this.issueTokens(user);
  }

  async setupMfa(user: RequestUser): Promise<{ secret: string; uri: string }> {
    const secret = generateSecret();
    const uri = generateURI({
      issuer: this.config.get<string>('MFA_ISSUER') ?? 'ERP',
      label: user.phone || user.email,
      secret
    });
    await this.db
      .update(users)
      .set({ mfaSecret: secret, updatedAt: new Date() })
      .where(eq(users.id, user.id));
    return { secret, uri };
  }

  async enableMfa(user: RequestUser, input: MfaEnableRequest): Promise<{ enabled: boolean }> {
    const found = await this.db.select().from(users).where(eq(users.id, user.id)).limit(1);
    if (!found[0]?.mfaSecret) throw new AppError('MFA_INVALID', 400);
    const result = await verify({ secret: found[0].mfaSecret, token: input.code, epochTolerance: 30 });
    if (!result.valid) throw new AppError('MFA_INVALID', 400);
    await this.db
      .update(users)
      .set({ mfaEnabled: true, version: found[0].version + 1, updatedAt: new Date() })
      .where(eq(users.id, user.id));
    return { enabled: true };
  }

  async disableMfa(user: RequestUser): Promise<{ enabled: boolean }> {
    await this.db
      .update(users)
      .set({ mfaEnabled: false, mfaSecret: null, updatedAt: new Date() })
      .where(eq(users.id, user.id));
    return { enabled: false };
  }

  async changePassword(user: RequestUser, input: ChangePasswordRequest): Promise<{ changed: boolean }> {
    const found = await this.db.select().from(users).where(eq(users.id, user.id)).limit(1);
    const current = found[0];
    if (!current || !(await argon2.verify(current.passwordHash, input.currentPassword))) {
      throw new AppError('PASSWORD_INVALID', 400);
    }
    const passwordHash = await argon2.hash(input.newPassword, { type: argon2.argon2id });
    await this.db
      .update(users)
      .set({ passwordHash, version: current.version + 1, updatedAt: new Date() })
      .where(eq(users.id, user.id));
    return { changed: true };
  }

  async me(user: RequestUser): Promise<MeResponse> {
    const permissions = await this.rolePermissions.getPermissions(user.role);
    const rows = await this.db
      .select({ departmentId: users.departmentId, departmentName: departments.name })
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, user.id))
      .limit(1);
    const department = rows[0];
    return {
      id: user.id,
      email: user.email,
      phone: user.phone ?? undefined,
      displayName: user.displayName,
      role: user.role,
      active: user.active,
      mfaEnabled: user.mfaEnabled,
      departmentId: department?.departmentId ?? undefined,
      departmentName: department?.departmentName ?? undefined,
      permissions: [...permissions]
    };
  }

  private async issueTokens(
    user: typeof users.$inferSelect
  ): Promise<LoginResponse> {
    let departmentName: string | null = null;
    if (user.departmentId) {
      const depRows = await this.db
        .select({ name: departments.name })
        .from(departments)
        .where(eq(departments.id, user.departmentId))
        .limit(1);
      departmentName = depRows[0]?.name ?? null;
    }

    const sessionUser: SessionUser = {
      id: user.id,
      email: user.email,
      phone: user.phone ?? undefined,
      displayName: user.displayName,
      role: user.role,
      active: user.active,
      mfaEnabled: user.mfaEnabled,
      departmentId: user.departmentId,
      departmentName: departmentName ?? undefined
    };

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, ...sessionUser, mfaVerified: true, remoteVerified: false },
      {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: ttlSeconds(this.config.get<string>('jwt.accessTtl'), 900)
      }
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, purpose: 'refresh' },
      {
        secret: this.config.get<string>('jwt.refreshSecret'),
        expiresIn: ttlSeconds(this.config.get<string>('jwt.refreshTtl'), 604800)
      }
    );

    await this.db.insert(sessions).values({
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    return { accessToken, refreshToken, expiresIn: 900, user: sessionUser };
  }
}
