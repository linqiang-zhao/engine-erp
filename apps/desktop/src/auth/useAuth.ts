import { useCallback, useEffect, useState } from 'react';
import {
  ROLES,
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
    const role: Role = ROLES.includes(payload.role as Role) ? (payload.role as Role) : 'viewer';
    return {
      id: typeof payload.id === 'string' ? payload.id : '',
      email: typeof payload.email === 'string' ? payload.email : '',
      displayName: typeof payload.displayName === 'string' ? payload.displayName : '当前用户',
      role,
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

  useEffect(() => {
    apiClient
      .get<MeResponse>('/auth/me')
      .then(setUser)
      .catch((error: Error) => {
        console.error('加载当前用户失败，使用本地会话', error);
        setUser(fallbackUserFromToken());
      })
      .finally(() => setLoading(false));
  }, []);

  const can = useCallback(
    (permission: string) =>
      user?.role === 'super_admin' || (user?.permissions.includes(permission) ?? false),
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

  return { user, can, logout, switchUser, loading };
}
