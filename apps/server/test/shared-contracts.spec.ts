import { describe, expect, it } from 'vitest';
import {
  changePasswordSchema,
  createApiError,
  createUserRequestSchema,
  hasPermission,
  loginRequestSchema,
  PERMISSIONS,
  setUserActiveSchema,
  updateUserRequestSchema
} from '@erp/shared';

describe('shared contracts', () => {
  it('验证登录请求', () => {
    const result = loginRequestSchema.safeParse({ email: 'admin@erp.local', password: 'Admin@123456' });
    expect(result.success).toBe(true);
  });

  it('验证创建用户请求', () => {
    const result = createUserRequestSchema.safeParse({
      displayName: '张三',
      phone: '13812345678',
      email: 'zhangsan@example.com',
      role: 'manager'
    });
    expect(result.success).toBe(true);
  });

  it('验证用户资料与状态更新请求', () => {
    expect(updateUserRequestSchema.safeParse({ displayName: '李四', active: false }).success).toBe(true);
    expect(setUserActiveSchema.safeParse({ active: true }).success).toBe(true);
  });

  it('验证修改密码请求', () => {
    expect(changePasswordSchema.safeParse({ currentPassword: 'Admin@123456', newPassword: 'New@123456' }).success).toBe(true);
    expect(changePasswordSchema.safeParse({ currentPassword: 'short', newPassword: 'New@123456' }).success).toBe(false);
  });

  it('按角色判定权限', () => {
    expect(hasPermission('admin', PERMISSIONS.BACKUP_RESTORE)).toBe(true);
    expect(hasPermission('viewer', PERMISSIONS.BACKUP_RESTORE)).toBe(false);
  });

  it('生成脱敏错误码', () => {
    expect(createApiError('VERSION_CONFLICT').code).toBe('VERSION_CONFLICT');
  });
});
