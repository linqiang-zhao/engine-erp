import { describe, expect, it } from 'vitest';
import { createApiError, hasPermission, loginRequestSchema, PERMISSIONS } from '@erp/shared';

describe('shared contracts', () => {
  it('验证登录请求', () => {
    const result = loginRequestSchema.safeParse({ email: 'admin@erp.local', password: 'Admin@123456' });
    expect(result.success).toBe(true);
  });

  it('按角色判定权限', () => {
    expect(hasPermission('admin', PERMISSIONS.BACKUP_RESTORE)).toBe(true);
    expect(hasPermission('viewer', PERMISSIONS.BACKUP_RESTORE)).toBe(false);
  });

  it('生成脱敏错误码', () => {
    expect(createApiError('VERSION_CONFLICT').code).toBe('VERSION_CONFLICT');
  });
});
