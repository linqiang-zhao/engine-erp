import { z } from 'zod';
import { DATA_SCOPES, ROLES } from '../permissions';
import { phoneSchema } from './auth';

const nullableDepartmentId = z.string().uuid().nullable();

export const createUserRequestSchema = z.object({
  displayName: z.string().min(2).max(50),
  phone: phoneSchema,
  email: z.string().email(),
  role: z.enum(ROLES).default('viewer'),
  departmentId: nullableDepartmentId.optional()
});

export type CreateUserRequest = z.infer<typeof createUserRequestSchema>;

export const updateUserRequestSchema = z.object({
  displayName: z.string().min(2).max(50).optional(),
  phone: phoneSchema.optional(),
  email: z.string().email().optional(),
  role: z.enum(ROLES).optional(),
  active: z.boolean().optional(),
  departmentId: nullableDepartmentId.optional()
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
  role: z.enum(ROLES)
});

export type UpdateUserRoleRequest = z.infer<typeof updateUserRoleSchema>;

export const roleDtoSchema = z.object({
  name: z.enum(ROLES),
  description: z.string(),
  permissions: z.array(z.string()),
  dataScope: z.enum(DATA_SCOPES)
});

export type RoleDto = z.infer<typeof roleDtoSchema>;

export const updateRoleDataScopeSchema = z.object({
  dataScope: z.enum(DATA_SCOPES)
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
  role: z.enum(ROLES),
  active: z.boolean(),
  departmentId: z.string().uuid().nullable(),
  departmentName: z.string().nullable(),
  mfaEnabled: z.boolean(),
  lastLoginAt: z.string().nullable(),
  createdAt: z.string()
});

export type UserDto = z.infer<typeof userDtoSchema>;

export const updateRolePermissionsSchema = z.object({
  permissions: z.array(z.string())
});

export type UpdateRolePermissionsRequest = z.infer<typeof updateRolePermissionsSchema>;
