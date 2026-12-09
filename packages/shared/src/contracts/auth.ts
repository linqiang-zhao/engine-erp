import { z } from 'zod';
import { roleNameSchema } from '../permissions';

export const phoneSchema = z.string().regex(/^1[3-9]\d{9}$/, '手机号格式不正确');

const loginRequestBaseSchema = z.object({
  account: z.string().min(5).optional(),
  email: z.string().email().optional(),
  password: z.string().min(8).max(128)
});

export const loginRequestSchema = loginRequestBaseSchema.refine(
  (value) => Boolean(value.account || value.email),
  { message: '请输入手机号或邮箱' }
);

export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const registerRequestSchema = loginRequestBaseSchema
  .extend({
    displayName: z.string().min(2).max(50),
    phone: phoneSchema.optional()
  })
  .refine((value) => Boolean(value.account || value.email || value.phone), {
    message: '请输入手机号或邮箱'
  });

export type RegisterRequest = z.infer<typeof registerRequestSchema>;

export const mfaVerifySchema = z.object({
  challengeToken: z.string().min(16),
  code: z.string().regex(/^\d{6}$/, '验证码必须是 6 位数字')
});

export type MfaVerifyRequest = z.infer<typeof mfaVerifySchema>;

export const mfaEnableRequestSchema = z.object({
  code: z.string().regex(/^\d{6}$/, '验证码必须是 6 位数字')
});

export type MfaEnableRequest = z.infer<typeof mfaEnableRequestSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(8).max(128),
  newPassword: z.string().min(8).max(128)
});

export type ChangePasswordRequest = z.infer<typeof changePasswordSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(16)
});

export type RefreshTokenRequest = z.infer<typeof refreshTokenSchema>;

export const sessionUserSchema = z.object({
  id: z.string().uuid(),
  phone: z.string().optional(),
  email: z.string().email(),
  displayName: z.string().min(1),
  role: roleNameSchema,
  active: z.boolean(),
  mfaEnabled: z.boolean(),
  departmentId: z.string().uuid().nullable().optional(),
  departmentName: z.string().nullable().optional()
});

export type SessionUser = z.infer<typeof sessionUserSchema>;

export const meResponseSchema = sessionUserSchema.extend({
  permissions: z.array(z.string())
});

export type MeResponse = z.infer<typeof meResponseSchema>;

export const loginResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().int().positive(),
  user: sessionUserSchema
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;

export const mfaChallengeSchema = z.object({
  mfaRequired: z.literal(true),
  challengeToken: z.string()
});

export type MfaChallenge = z.infer<typeof mfaChallengeSchema>;
