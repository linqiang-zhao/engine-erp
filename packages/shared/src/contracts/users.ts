import { z } from 'zod';
import { ROLES } from '../permissions';
import { phoneSchema } from './auth';

export const createUserRequestSchema = z.object({
  displayName: z.string().min(2).max(50),
  phone: phoneSchema,
  email: z.string().email(),
  role: z.enum(ROLES).default('viewer')
});

export type CreateUserRequest = z.infer<typeof createUserRequestSchema>;

export const updateUserRoleSchema = z.object({
  role: z.enum(ROLES)
});

export type UpdateUserRoleRequest = z.infer<typeof updateUserRoleSchema>;

export const roleDtoSchema = z.object({
  name: z.enum(ROLES),
  description: z.string(),
  permissions: z.array(z.string())
});

export type RoleDto = z.infer<typeof roleDtoSchema>;

export const updateRolePermissionsSchema = z.object({
  permissions: z.array(z.string())
});

export type UpdateRolePermissionsRequest = z.infer<typeof updateRolePermissionsSchema>;
