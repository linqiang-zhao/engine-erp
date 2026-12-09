import { describe, expect, it } from 'vitest';
import {
  DATA_SCOPES,
  DATA_SCOPE_LABELS,
  DEFAULT_ROLE_DATA_SCOPES,
  PERMISSION_CATALOG,
  PERMISSIONS,
  ROLES,
  buildDepartmentTree,
  createDepartmentSchema,
  createUserRequestSchema,
  resolveDataScope,
  updateRoleDataScopeSchema,
  updateUserDepartmentSchema
} from '@erp/shared';
import { DataScopeService } from '../src/common/services/data-scope.service';
import type { RequestUser } from '../src/types/request-user.interface';

describe('数据权限范围定义', () => {
  it('包含四种数据范围且标签齐全', () => {
    expect(DATA_SCOPES).toEqual(['SELF', 'CURRENT_DEPT', 'DEPT_AND_BELOW', 'ALL']);
    expect(Object.keys(DATA_SCOPE_LABELS)).toEqual([...DATA_SCOPES]);
  });

  it('每个角色都有默认数据范围', () => {
    for (const role of ROLES) {
      expect(DEFAULT_ROLE_DATA_SCOPES[role]).toBeDefined();
    }
    expect(DEFAULT_ROLE_DATA_SCOPES.super_admin).toBe('ALL');
    expect(DEFAULT_ROLE_DATA_SCOPES.admin).toBe('ALL');
  });

  it('数据范围接口校验非法值', () => {
    expect(updateRoleDataScopeSchema.safeParse({ dataScope: 'SELF' }).success).toBe(true);
    expect(updateRoleDataScopeSchema.safeParse({ dataScope: 'MY_TEAM' }).success).toBe(false);
  });

  it('用户级数据范围优先于角色配置，管理员始终为全部部门', () => {
    expect(resolveDataScope('viewer', 'CURRENT_DEPT', 'SELF')).toBe('CURRENT_DEPT');
    expect(resolveDataScope('viewer', null, 'DEPT_AND_BELOW')).toBe('DEPT_AND_BELOW');
    expect(resolveDataScope('viewer', null, null)).toBe('SELF');
    expect(resolveDataScope('admin', 'SELF', 'SELF')).toBe('ALL');
    expect(resolveDataScope('super_admin', 'SELF', 'SELF')).toBe('ALL');
  });
});

describe('管理员数据范围', () => {
  it('管理员与超级管理员忽略角色表中被降级的 SELF 配置', async () => {
    const fakeDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [{ departmentId: null, dataScope: 'SELF' }]
          })
        })
      })
    };
    const service = new DataScopeService(fakeDb as never);

    for (const role of ['admin', 'super_admin'] as const) {
      const user: RequestUser = {
        id: '00000000-0000-4000-8000-000000000001',
        email: `${role}@erp.local`,
        displayName: role,
        role,
        active: true,
        mfaEnabled: false,
        mfaVerified: true,
        remoteVerified: false
      };
      expect((await service.getContext(user)).scope).toBe('ALL');
      expect(await service.visibleUserIds(user)).toBeNull();
    }
  });
});

describe('部门模块契约', () => {
  it('将平铺部门列表组装为树结构', () => {
    const tree = buildDepartmentTree([
      { id: 'root', name: '总公司', parentId: null, description: null, createdAt: '2026-01-01T00:00:00Z' },
      { id: 'rd', name: '研发部', parentId: 'root', description: null, createdAt: '2026-01-01T00:00:00Z' },
      { id: 'market', name: '市场部', parentId: 'root', description: null, createdAt: '2026-01-01T00:00:00Z' },
      { id: 'fe', name: '前端组', parentId: 'rd', description: null, createdAt: '2026-01-01T00:00:00Z' }
    ]);

    expect(tree).toHaveLength(1);
    expect(tree[0]?.name).toBe('总公司');
    expect(tree[0]?.children.map((item) => item.name)).toEqual(['研发部', '市场部']);
    expect(tree[0]?.children[0]?.children[0]?.name).toBe('前端组');
  });

  it('创建部门必须携带名称，上级部门可选', () => {
    expect(createDepartmentSchema.safeParse({ name: '研发部' }).success).toBe(true);
    expect(createDepartmentSchema.safeParse({ name: '研发部', parentId: null }).success).toBe(true);
    expect(createDepartmentSchema.safeParse({ name: '' }).success).toBe(false);
    expect(createDepartmentSchema.safeParse({ name: '研发部', parentId: 'not-uuid' }).success).toBe(false);
  });

  it('用户可选所属部门', () => {
    const parsed = updateUserDepartmentSchema.safeParse({ departmentId: null });
    expect(parsed.success).toBe(true);

    const withDept = createUserRequestSchema.safeParse({
      displayName: '张三',
      phone: '13800000003',
      email: 'zhangsan@erp.local',
      departmentId: null
    });
    expect(withDept.success).toBe(true);
  });

  it('权限目录包含部门管理与用户中心', () => {
    const codes = PERMISSION_CATALOG.map((item) => item.code);
    expect(codes).toContain(PERMISSIONS.DEPARTMENT_MANAGE);
    expect(codes).toContain(PERMISSIONS.SETTINGS_VIEW);

    const settings = PERMISSION_CATALOG.find((item) => item.code === PERMISSIONS.SETTINGS_VIEW);
    expect(settings?.label).toBe('用户中心');
  });
});
