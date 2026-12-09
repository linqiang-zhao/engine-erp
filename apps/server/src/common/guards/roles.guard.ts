import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasFullPermissions, type Permission, type Role } from '@erp/shared';
import type { RequestUser } from '../../types/request-user.interface';
import { MFA_KEY, PERMISSIONS_KEY, ROLES_KEY } from '../decorators/roles.decorator';
import { RolePermissionService } from '../services/role-permission.service';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rolePermissions: RolePermissionService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const user = context.switchToHttp().getRequest().user as RequestUser | undefined;
    if (!user) throw new ForbiddenException();

    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    const requiredPermissions = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()]
    );
    const requireMfa = this.reflector.getAllAndOverride<boolean>(MFA_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    if (!hasFullPermissions(user.role) && requiredRoles?.length && !requiredRoles.includes(user.role)) {
      throw new ForbiddenException();
    }

    if (!hasFullPermissions(user.role) && requiredPermissions?.length) {
      const granted = await this.rolePermissions.getPermissions(user.role);
      if (!requiredPermissions.every((permission) => granted.includes(permission))) {
        throw new ForbiddenException();
      }
    }

    if (requireMfa && user.mfaEnabled && !user.mfaVerified) {
      throw new ForbiddenException();
    }

    return true;
  }
}
