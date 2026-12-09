import { describe, expect, it } from 'vitest';
import {
  PERMISSIONS,
  PERMISSION_CATALOG,
  ROLE_PERMISSIONS,
  hasFullPermissions,
  roleNameSchema,
  hasPermission,
  isSuperAdmin,
  resolvePermissions
} from '@erp/shared';

describe('RBAC 权限模型', () => {
  it('超级管理员始终拥有全部权限且不可被覆盖', () => {
    expect(isSuperAdmin('super_admin')).toBe(true);
    expect(resolvePermissions('super_admin', ['board:view'])).toEqual(Object.values(PERMISSIONS));
  });

  it('管理员默认拥有全部权限', () => {
    expect(ROLE_PERMISSIONS.admin).toEqual(Object.values(PERMISSIONS));
  });

  it('系统管理员始终拥有全部权限且不可被存储配置降权', () => {
    expect(hasFullPermissions('admin')).toBe(true);
    expect(hasFullPermissions('super_admin')).toBe(true);
    expect(hasFullPermissions('manager')).toBe(false);
    expect(resolvePermissions('admin', [PERMISSIONS.BOARD_VIEW])).toEqual(Object.values(PERMISSIONS));
    expect(hasPermission('admin', PERMISSIONS.BACKUP_RESTORE, [])).toBe(true);
  });

  it('角色权限支持服务端覆盖', () => {
    const permissions = resolvePermissions('viewer', [PERMISSIONS.PROJECT_VIEW, 'unknown:permission']);
    expect(permissions).toEqual([PERMISSIONS.PROJECT_VIEW]);
    expect(hasPermission('viewer', PERMISSIONS.REPORT_EXPORT, [PERMISSIONS.PROJECT_VIEW])).toBe(false);
  });

  it('自定义角色使用存储权限且没有默认权限', () => {
    expect(roleNameSchema.safeParse('project_lead').success).toBe(true);
    expect(roleNameSchema.safeParse('Project Lead').success).toBe(false);
    expect(resolvePermissions('project_lead', [PERMISSIONS.BOARD_VIEW])).toEqual([PERMISSIONS.BOARD_VIEW]);
    expect(resolvePermissions('project_lead')).toEqual([]);
  });

  it('无存储权限时回退到默认角色权限', () => {
    expect(resolvePermissions('viewer')).toEqual(ROLE_PERMISSIONS.viewer);
  });

  it('权限目录覆盖菜单与按钮权限', () => {
    const groups = new Set(PERMISSION_CATALOG.map((item) => item.group));
    expect(groups.has('menu')).toBe(true);
    expect(groups.has('button')).toBe(true);
    expect(PERMISSION_CATALOG.some((item) => item.code === PERMISSIONS.ROLE_MANAGE)).toBe(true);
  });
});
