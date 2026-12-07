import { useEffect, useMemo, useState } from 'react';
import { Check, KeyRound, LogOut, ShieldCheck, UserRound, Users } from 'lucide-react';
import type { MeResponse, PermissionItem, Role, RoleDto } from '@erp/shared';
import { apiClient } from '../../api/client';
import { useAuth } from '../../auth/useAuth';

interface UserRow {
  id: string;
  email: string;
  phone?: string | null;
  initialPassword?: string;
  displayName: string;
  role: Role;
  mfaEnabled: boolean;
  createdAt: string;
}

const TABS = ['用户管理', '角色权限', '菜单权限', '按钮权限', '个人安全'] as const;

export function SettingsPage() {
  const { user, can, logout, switchUser } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]>('用户管理');
  const [catalog, setCatalog] = useState<PermissionItem[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role>('admin');
  const [draft, setDraft] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ displayName: '', phone: '', email: '', role: 'viewer' as Role });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    apiClient.get<PermissionItem[]>('/permissions/catalog').then(setCatalog).catch((error: Error) => console.error(error));
    apiClient.get<RoleDto[]>('/roles').then((rows) => {
      setRoles(rows);
      const role = rows.find((item) => item.name === selectedRole);
      if (role) setDraft([...role.permissions]);
    }).catch((error: Error) => console.error(error));
  }, [selectedRole]);

  useEffect(() => {
    if (can('user:manage')) {
      apiClient.get<UserRow[]>('/users').then(setUsers).catch((error: Error) => console.error(error));
    }
  }, [can]);

  const grouped = useMemo(() => ({
    menu: catalog.filter((item) => item.group === 'menu'),
    button: catalog.filter((item) => item.group === 'button'),
    api: catalog.filter((item) => item.group === 'api')
  }), [catalog]);

  const chooseRole = (role: Role) => {
    setSelectedRole(role);
    const found = roles.find((item) => item.name === role);
    setDraft(found ? [...found.permissions] : []);
  };

  const savePermissions = () => {
    apiClient
      .put<RoleDto>(`/roles/${selectedRole}/permissions`, { permissions: draft })
      .then((updated) => {
        setRoles((current) => current.map((item) => (item.name === updated.name ? updated : item)));
        setMessage(`${selectedRole} 权限已保存`);
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const createUser = () => {
    if (!form.displayName.trim()) return setFormError('请输入姓名');
    if (!/^1[3-9]\d{9}$/.test(form.phone)) return setFormError('请输入正确的手机号');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setFormError('请输入正确的邮箱');
    setFormError('');
    apiClient
      .post<UserRow>('/users', form)
      .then((created) => {
        setUsers((current) => [...current, created]);
        setForm({ displayName: '', phone: '', email: '', role: 'viewer' });
        setDialogOpen(false);
        setMessage(`用户创建成功，初始密码：${created.initialPassword ?? 'Erp@123456'}`);
      })
      .catch((error: Error) => setFormError(error.message));
  };

  const changeUserRole = (id: string, role: Role) => {
    apiClient
      .patch(`/users/${id}/role`, { role })
      .then(() => {
        setUsers((current) => current.map((item) => (item.id === id ? { ...item, role } : item)));
        setMessage('用户角色已更新');
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const togglePermission = (code: string) => {
    setDraft((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  };

  const renderUserManagement = () => (
    <div className="space-y-5">
      {can('user:manage') ? (
        <section className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div>
            <h2 className="text-base font-semibold text-slate-900">用户管理</h2>
            <p className="mt-1 text-xs text-slate-500">创建用户时使用手机号作为登录账号</p>
          </div>
          <button type="button" onClick={() => { setFormError(''); setDialogOpen(true); }} className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            新增用户
          </button>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">用户列表</h2>
          <span className="text-xs text-slate-400">共 {users.length} 人</span>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-100">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr><th className="px-4 py-3">姓名</th><th>手机号</th><th>邮箱</th><th>角色</th><th>MFA</th></tr>
            </thead>
            <tbody>
              {users.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-800">{item.displayName}</td>
                  <td className="text-slate-600">{item.phone ?? '—'}</td>
                  <td className="text-slate-600">{item.email}</td>
                  <td>
                    {can('user:manage') ? (
                      <select value={item.role} onChange={(e) => changeUserRole(item.id, e.target.value as Role)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs">
                        {['super_admin', 'admin', 'manager', 'member', 'viewer'].map((role) => <option key={role}>{role}</option>)}
                      </select>
                    ) : <span className="text-slate-600">{item.role}</span>}
                  </td>
                  <td>{item.mfaEnabled ? <Check size={15} className="text-emerald-500" /> : <span className="text-xs text-slate-400">未启用</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );

  const renderRolePermissions = () => (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">角色权限配置</h2>
          <p className="mt-1 text-xs text-slate-500">选择角色后勾选权限，保存后服务端立即生效</p>
        </div>
        <div className="flex gap-2">
          {roles.map((role) => (
            <button key={role.name} type="button" onClick={() => chooseRole(role.name)} className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium ${selectedRole === role.name ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
              {role.name}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-4">
        {(['menu', 'button', 'api'] as const).map((group) => (
          <div key={group} className="rounded-xl border border-slate-100 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{group}</p>
            <div className="space-y-2">
              {grouped[group].map((item) => (
                <label key={item.code} className="flex cursor-pointer items-start gap-2 rounded-lg p-2 hover:bg-slate-50">
                  <input type="checkbox" checked={draft.includes(item.code)} onChange={() => togglePermission(item.code)} className="mt-0.5 accent-blue-600" />
                  <span>
                    <span className="block text-sm font-medium text-slate-800">{item.label}</span>
                    <span className="block font-mono text-[10px] text-slate-400">{item.code}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={savePermissions} disabled={!can('role:manage')} className="mt-5 cursor-pointer rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">保存权限</button>
    </section>
  );

  const renderMatrix = (group: 'menu' | 'button') => (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
      <h2 className="text-base font-semibold text-slate-900">{group === 'menu' ? '菜单权限矩阵' : '按钮权限矩阵'}</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr><th className="px-4 py-3">权限项</th>{roles.map((role) => <th key={role.name} className="px-4 py-3 text-center">{role.name}</th>)}</tr>
          </thead>
          <tbody>
            {grouped[group].map((item) => (
              <tr key={item.code} className="border-t border-slate-100">
                <td className="px-4 py-3"><span className="font-medium text-slate-800">{item.label}</span><span className="ml-2 font-mono text-[10px] text-slate-400">{item.code}</span></td>
                {roles.map((role) => (
                  <td key={role.name} className="px-4 py-3 text-center">
                    {role.permissions.includes(item.code) ? <Check size={16} className="mx-auto text-emerald-500" /> : <span className="text-slate-300">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">设置中心</h1>
            <p className="mt-1 text-sm text-slate-500">用户、角色、菜单与按钮权限统一管理</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={16} className="text-blue-600" /> RBAC 权限模型</div>
        </div>
        <div className="mt-5 flex gap-2">
          {TABS.map((item) => (
            <button key={item} type="button" onClick={() => setTab(item)} className={`cursor-pointer rounded-full px-4 py-2 text-xs font-medium ${tab === item ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{item}</button>
          ))}
        </div>
      </section>

      {message ? <p className="rounded-xl bg-blue-50 px-4 py-2 text-xs text-blue-700">{message}</p> : null}

      {tab === '用户管理' ? renderUserManagement() : null}
      {tab === '角色权限' ? renderRolePermissions() : null}
      {tab === '菜单权限' ? renderMatrix('menu') : null}
      {tab === '按钮权限' ? renderMatrix('button') : null}
      {tab === '个人安全' ? (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center gap-3"><KeyRound className="text-blue-600" size={20} /><h2 className="text-base font-semibold text-slate-900">当前账号</h2></div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">姓名</p><p className="mt-1 font-medium text-slate-800">{user?.displayName ?? '加载中'}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">邮箱</p><p className="mt-1 font-medium text-slate-800">{user?.email ?? '加载中'}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">角色</p><p className="mt-1 font-medium text-slate-800">{user?.role ?? '加载中'}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">MFA</p><p className="mt-1 font-medium text-slate-800">{user?.mfaEnabled ? '已启用' : '未启用'}</p></div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(user?.permissions ?? []).map((permission) => <span key={permission} className="rounded-full bg-blue-50 px-2 py-1 font-mono text-[10px] text-blue-700">{permission}</span>)}
          </div>
          <div className="mt-5 flex gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={switchUser} className="flex cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100">
              <UserRound size={16} /> 切换用户
            </button>
            <button type="button" onClick={logout} className="flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-100">
              <LogOut size={16} /> 退出登录
            </button>
          </div>
        </section>
      ) : null}

      {dialogOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-6 backdrop-blur-sm" onClick={() => setDialogOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">新增用户</h2>
                <p className="mt-1 text-xs text-slate-500">手机号将作为登录账号，初始密码由系统生成</p>
              </div>
              <button type="button" onClick={() => setDialogOpen(false)} className="cursor-pointer text-slate-400 hover:text-slate-700">关闭</button>
            </div>

            <div className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">姓名</span>
                <input value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:bg-white" placeholder="请输入姓名" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">手机号（登录账号）</span>
                <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value.replace(/\D/g, '').slice(0, 11) })} inputMode="numeric" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:bg-white" placeholder="请输入手机号" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">邮箱</span>
                <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:bg-white" placeholder="请输入邮箱" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">角色</span>
                <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as Role })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:bg-white">
                  {['super_admin', 'admin', 'manager', 'member', 'viewer'].map((role) => <option key={role}>{role}</option>)}
                </select>
              </label>
              {formError ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{formError}</p> : null}
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button type="button" onClick={() => setDialogOpen(false)} className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">取消</button>
              <button type="button" onClick={createUser} className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">创建用户</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
