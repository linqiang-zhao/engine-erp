import { useEffect, useMemo, useState } from 'react';
import { LogOut, ShieldCheck, UserRound } from 'lucide-react';
import type { PermissionItem, Role, RoleDto } from '@erp/shared';
import { apiClient } from '../api/client';
import { useAuth } from '../auth/useAuth';

interface UserRow {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  mfaEnabled: boolean;
}

const TABS = ['账号', '用户', '角色', '菜单', '按钮'] as const;

export function SettingsPage() {
  const { user, can, logout, switchUser } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]>('账号');
  const [catalog, setCatalog] = useState<PermissionItem[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [role, setRole] = useState<Role>('admin');
  const [draft, setDraft] = useState<string[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    apiClient.get<PermissionItem[]>('/permissions/catalog').then(setCatalog).catch((error: Error) => console.error(error));
    apiClient.get<RoleDto[]>('/roles').then((rows) => {
      setRoles(rows);
      const found = rows.find((item) => item.name === role);
      if (found) setDraft([...found.permissions]);
    }).catch((error: Error) => console.error(error));
  }, [role]);

  useEffect(() => {
    if (can('user:manage')) {
      apiClient.get<UserRow[]>('/users').then(setUsers).catch((error: Error) => console.error(error));
    }
  }, [can]);

  const grouped = useMemo(() => ({
    menu: catalog.filter((item) => item.group === 'menu'),
    button: catalog.filter((item) => item.group === 'button')
  }), [catalog]);

  const save = () => {
    apiClient
      .put<RoleDto>(`/roles/${role}/permissions`, { permissions: draft })
      .then((updated) => {
        setRoles((current) => current.map((item) => (item.name === updated.name ? updated : item)));
        setMessage('权限已保存');
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const changeRole = (id: string, next: Role) => {
    apiClient
      .patch(`/users/${id}/role`, { role: next })
      .then(() => {
        setUsers((current) => current.map((item) => (item.id === id ? { ...item, role: next } : item)));
        setMessage('角色已更新');
      })
      .catch((error: Error) => setMessage(error.message));
  };

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">设置中心</h1>
        <p className="mt-1 text-xs text-slate-500">用户、角色与权限配置</p>
      </div>

      <div className="flex gap-2 overflow-x-auto rounded-full bg-white p-1 shadow-sm">
        {TABS.map((item) => (
          <button key={item} type="button" onClick={() => setTab(item)} className={`flex-1 cursor-pointer whitespace-nowrap rounded-full px-3 py-2 text-xs font-medium ${tab === item ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>
            {item}
          </button>
        ))}
      </div>

      {message ? <p className="rounded-xl bg-blue-50 p-3 text-xs text-blue-700">{message}</p> : null}

      {tab === '账号' ? (
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><ShieldCheck size={17} className="text-blue-600" />当前账号</div>
          {[
            { label: '姓名', value: user?.displayName ?? '加载中' },
            { label: '邮箱', value: user?.email ?? '加载中' },
            { label: '角色', value: user?.role ?? '加载中' },
            { label: 'MFA', value: user?.mfaEnabled ? '已启用' : '未启用' }
          ].map((item) => (
            <div key={item.label} className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm">
              <span className="text-slate-500">{item.label}</span>
              <span className="font-medium text-slate-800">{item.value}</span>
            </div>
          ))}
          <div className="flex flex-wrap gap-1.5">
            {(user?.permissions ?? []).map((permission) => (
              <span key={permission} className="rounded-full bg-blue-50 px-2 py-1 font-mono text-[10px] text-blue-700">{permission}</span>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={switchUser} className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 py-3 text-sm font-semibold text-blue-700">
              <UserRound size={16} /> 切换用户
            </button>
            <button type="button" onClick={logout} className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 py-3 text-sm font-semibold text-rose-600">
              <LogOut size={16} /> 退出登录
            </button>
          </div>
        </section>
      ) : null}

      {tab === '用户' ? (
        <section className="space-y-3">
          {users.map((item) => (
            <div key={item.id} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-slate-800">{item.displayName}</p>
              <p className="mt-1 text-xs text-slate-500">{item.email}</p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-slate-500">角色</span>
                {can('user:manage') ? (
                  <select value={item.role} onChange={(event) => changeRole(item.id, event.target.value as Role)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs">
                    {['super_admin', 'admin', 'manager', 'member', 'viewer'].map((value) => <option key={value}>{value}</option>)}
                  </select>
                ) : <span className="text-xs font-medium text-slate-800">{item.role}</span>}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {tab === '角色' ? (
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex gap-2 overflow-x-auto">
            {roles.map((item) => (
              <button key={item.name} type="button" onClick={() => { setRole(item.name); setDraft([...item.permissions]); }} className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium ${role === item.name ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{item.name}</button>
            ))}
          </div>
          {catalog.map((item) => (
            <label key={item.code} className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 p-3">
              <input type="checkbox" checked={draft.includes(item.code)} onChange={() => setDraft((current) => current.includes(item.code) ? current.filter((code) => code !== item.code) : [...current, item.code])} className="accent-blue-600" />
              <span className="flex-1">
                <span className="block text-sm font-medium text-slate-800">{item.label}</span>
                <span className="block font-mono text-[10px] text-slate-400">{item.code}</span>
              </span>
            </label>
          ))}
          <button type="button" onClick={save} disabled={!can('role:manage')} className="w-full cursor-pointer rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white disabled:opacity-50">保存权限</button>
        </section>
      ) : null}

      {(tab === '菜单' || tab === '按钮') ? (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">{tab === '菜单' ? '菜单权限矩阵' : '按钮权限矩阵'}</h2>
          <div className="mt-3 space-y-3">
            {grouped[tab === '菜单' ? 'menu' : 'button'].map((item) => (
              <div key={item.code} className="rounded-xl bg-slate-50 p-3">
                <p className="text-sm font-medium text-slate-800">{item.label}</p>
                <p className="mt-0.5 font-mono text-[10px] text-slate-400">{item.code}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {roles.filter((itemRole) => itemRole.permissions.includes(item.code)).map((itemRole) => (
                    <span key={itemRole.name} className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700">{itemRole.name}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
