import { SetMetadata } from '@nestjs/common';
import type { Permission, Role } from '@erp/shared';

export const ROLES_KEY = 'required_roles';
export const PERMISSIONS_KEY = 'required_permissions';
export const MFA_KEY = 'require_mfa';

export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
export const RequireMfa = () => SetMetadata(MFA_KEY, true);
