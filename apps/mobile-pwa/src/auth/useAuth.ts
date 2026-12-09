import { useCallback, useEffect, useRef, useState } from 'react';
import {
  roleNameSchema,
  hasFullPermissions,
  resolvePermissions,
  type MeResponse,
  type Role
} from '@erp/shared';
import { apiClient, clearSession } from '../api/client';

function fallbackUserFromToken(): MeResponse | null {
  const token = localStorage.getItem('erp.accessToken');
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1] ?? '')) as Record<string, unknown>;
    const parsedRole = roleNameSchema.safeParse(payload.role);
    const role: Role = parsedRole.success ? parsedRole.data : 'viewer';
    return {
      id: typeof payload.id === 'string' ? payload.id : '',
      email: typeof payload.email === 'string' ? payload.email : '',
      displayName: typeof payload.displayName === 'string' ? payload.displayName : '当前用户',
      role,
      active: true,
      mfaEnabled: Boolean(payload.mfaEnabled),
      permissions: [...resolvePermissions(role)]
    };
  } catch (error) {
    console.error('解析本地会话失败', error);
    return null;
  }
}

export function useAuth() {
  const [user, setUser] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);

  const loadUser = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    try {
      const me = await apiClient.get<MeResponse>('/auth/me');
      if (currentRequest === requestId.current) setUser(me);
    } catch (error) {
      console.error('加载当前用户失败，使用本地会话', error);
      if (currentRequest === requestId.current) setUser(fallbackUserFromToken());
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const can = useCallback(
    (permission: string) =>
      hasFullPermissions(user?.role ?? 'viewer') || (user?.permissions.includes(permission) ?? false),
    [user]
  );

  const logout = useCallback(() => {
    clearSession();
    window.dispatchEvent(new CustomEvent('erp:unauthorized'));
  }, []);

  const switchUser = useCallback(() => {
    clearSession();
    window.dispatchEvent(new CustomEvent('erp:switch-user'));
  }, []);

  return { user, can, logout, switchUser, loading, reload: loadUser };
}
