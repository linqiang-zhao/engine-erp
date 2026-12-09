import { z } from 'zod';
import { DATA_SCOPES, roleNameSchema } from '../permissions';
import { phoneSchema } from './auth';

const nullableDepartmentId = z.string().uuid().nullable();
const nullableAvatarUrl = z.string().max(2048).nullable().optional();
const dataScopeSchema = z.enum(DATA_SCOPES);

export const uploadAvatarRequestSchema = z.object({
  fileName: z.string().min(1).max(255),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  contentBase64: z.string().min(1).max(14 * 1024 * 1024)
});

export type UploadAvatarRequest = z.infer<typeof uploadAvatarRequestSchema>;

export interface UploadAvatarResponse {
  url: string;
  fileName: string;
  sizeBytes: number;
}

export const createUserRequestSchema = z.object({
  displayName: z.string().min(2).max(50),
  phone: phoneSchema,
  email: z.string().email(),
  role: roleNameSchema.default('viewer'),
  dataScope: dataScopeSchema.optional(),
  departmentId: nullableDepartmentId.optional(),
  avatarUrl: nullableAvatarUrl
});

export type CreateUserRequest = z.infer<typeof createUserRequestSchema>;

export const updateUserRequestSchema = z.object({
  displayName: z.string().min(2).max(50).optional(),
  phone: phoneSchema.optional(),
  email: z.string().email().optional(),
  role: roleNameSchema.optional(),
  dataScope: dataScopeSchema.optional(),
  active: z.boolean().optional(),
  departmentId: nullableDepartmentId.optional(),
  avatarUrl: nullableAvatarUrl
});

export type UpdateUserRequest = z.infer<typeof updateUserRequestSchema>;

export const setUserActiveSchema = z.object({
  active: z.boolean()
});

export type SetUserActiveRequest = z.infer<typeof setUserActiveSchema>;

export const resetPasswordResponseSchema = z.object({
  id: z.string().uuid(),
  initialPassword: z.string()
});

export type ResetPasswordResponse = z.infer<typeof resetPasswordResponseSchema>;

export const updateUserRoleSchema = z.object({
  role: roleNameSchema
});

export type UpdateUserRoleRequest = z.infer<typeof updateUserRoleSchema>;

export const roleDtoSchema = z.object({
  name: roleNameSchema,
  description: z.string(),
  permissions: z.array(z.string()),
  dataScope: dataScopeSchema
});

export type RoleDto = z.infer<typeof roleDtoSchema>;

export const updateRoleDataScopeSchema = z.object({
  dataScope: dataScopeSchema
});

export type UpdateRoleDataScopeRequest = z.infer<typeof updateRoleDataScopeSchema>;

/** 用户自行选择所属部门 */
export const updateUserDepartmentSchema = z.object({
  departmentId: nullableDepartmentId
});

export type UpdateUserDepartmentRequest = z.infer<typeof updateUserDepartmentSchema>;

export const userDtoSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  phone: z.string().nullable(),
  displayName: z.string(),
  role: roleNameSchema,
  dataScope: dataScopeSchema,
  active: z.boolean(),
  departmentId: z.string().uuid().nullable(),
  departmentName: z.string().nullable(),
  mfaEnabled: z.boolean(),
  avatarUrl: z.string().nullable(),
  lastLoginAt: z.string().nullable(),
  createdAt: z.string()
});

export type UserDto = z.infer<typeof userDtoSchema>;

export const updateRolePermissionsSchema = z.object({
  permissions: z.array(z.string())
});

export type UpdateRolePermissionsRequest = z.infer<typeof updateRolePermissionsSchema>;

export const createRoleSchema = z.object({
  name: roleNameSchema,
  description: z.string().trim().max(100).optional(),
  permissions: z.array(z.string()).default([]),
  dataScope: z.enum(DATA_SCOPES).default('SELF')
});

export type CreateRoleRequest = z.infer<typeof createRoleSchema>;
