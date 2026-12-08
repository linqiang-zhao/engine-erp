import { describe, expect, it } from 'vitest';
import {
  DATA_SCOPES,
  DATA_SCOPE_LABELS,
  DEFAULT_ROLE_DATA_SCOPES,
  PERMISSION_CATALOG,
  PERMISSIONS,
  ROLES,
  createDepartmentSchema,
  createUserRequestSchema,
  updateRoleDataScopeSchema,
  updateUserDepartmentSchema
} from '@erp/shared';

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
  });

  it('数据范围接口校验非法值', () => {
    expect(updateRoleDataScopeSchema.safeParse({ dataScope: 'SELF' }).success).toBe(true);
    expect(updateRoleDataScopeSchema.safeParse({ dataScope: 'MY_TEAM' }).success).toBe(false);
  });
});

describe('部门模块契约', () => {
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
