import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  KeyRound,
  LogOut,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserPlus,
  UserRound
} from 'lucide-react';
import {
  DATA_SCOPES,
  DATA_SCOPE_LABELS,
  type DataScope,
  type DepartmentDto,
  type PermissionItem,
  type Role,
  type RoleDto
} from '@erp/shared';
import { apiClient } from '../api/client';
import { useAuth } from '../auth/useAuth';

interface UserRow {
  id: string;
  email: string;
  phone?: string | null;
  initialPassword?: string;
  displayName: string;
  role: Role;
  departmentId?: string | null;
  departmentName?: string | null;
  active: boolean;
  mfaEnabled: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

const TABS = ['账号', '用户', '部门', '角色', '菜单', '按钮'] as const;

export function SettingsPage() {
  const { user, can, logout, switchUser, reload } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]>('账号');
  const [catalog, setCatalog] = useState<PermissionItem[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentDto[]>([]);
  const [role, setRole] = useState<Role>('admin');
  const [draft, setDraft] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ displayName: '', phone: '', email: '', role: 'viewer' as Role, departmentId: '' });
  const [deptForm, setDeptForm] = useState({ name: '', parentId: '', description: '' });
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [deptDialogOpen, setDeptDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');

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

  useEffect(() => {
    apiClient.get<DepartmentDto[]>('/departments').then(setDepartments).catch((error: Error) => console.error(error));
  }, []);

  useEffect(() => {
    if (can('user:manage')) {
      apiClient.get<UserRow[]>('/users').then(setUsers).catch((error: Error) => console.error(error));
    }
  }, [can]);

  const departmentName = (id: string | null | undefined) =>
    id ? (departments.find((dept) => dept.id === id)?.name ?? '—') : '—';

  const openCreateUser = () => {
    setEditingId(null);
    setForm({ displayName: '', phone: '', email: '', role: 'viewer', departmentId: '' });
    setFormError('');
    setDialogOpen(true);
  };

  const openEditUser = (item: UserRow) => {
    setEditingId(item.id);
    setForm({
      displayName: item.displayName,
      phone: item.phone ?? '',
      email: item.email,
      role: item.role,
      departmentId: item.departmentId ?? ''
    });
    setFormError('');
    setDialogOpen(true);
  };

  const submitUser = () => {
    if (!form.displayName.trim()) return setFormError('请输入姓名');
    if (!/^1[3-9]\d{9}$/.test(form.phone)) return setFormError('请输入正确的手机号');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setFormError('请输入正确的邮箱');
    setFormError('');
    const payload = { ...form, departmentId: form.departmentId || null };
    const request = editingId
      ? apiClient.patch<UserRow>(`/users/${editingId}`, payload)
      : apiClient.post<UserRow>('/users', payload);

    request
      .then((result) => {
        setUsers((current) => editingId
          ? current.map((item) => (item.id === editingId ? { ...item, ...result } : item))
          : [...current, result]);
        setDialogOpen(false);
        setMessage(editingId ? '用户信息已更新' : `用户创建成功，初始密码：${result.initialPassword ?? 'Erp@123456'}`);
      })
      .catch((error: Error) => setFormError(error.message));
  };

  const resetPassword = (id: string) => {
    apiClient
      .post<{ id: string; initialPassword: string }>(`/users/${id}/reset-password`, {})
      .then((result) => setMessage(`密码已重置：${result.initialPassword}`))
      .catch((error: Error) => setMessage(error.message));
  };

  const toggleActive = (item: UserRow) => {
    apiClient
      .patch<UserRow>(`/users/${item.id}/active`, { active: !item.active })
      .then((updated) => {
        setUsers((current) => current.map((row) => (row.id === item.id ? { ...row, ...updated } : row)));
        setMessage(updated.active ? '用户已启用' : '用户已停用');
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

  const save = () => {
    apiClient
      .put<RoleDto>(`/roles/${role}/permissions`, { permissions: draft })
      .then((updated) => {
        setRoles((current) => current.map((item) => (item.name === updated.name ? updated : item)));
        setMessage('权限已保存');
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const changeDataScope = (scope: DataScope) => {
    apiClient
      .put<RoleDto>(`/roles/${role}/data-scope`, { dataScope: scope })
      .then((updated) => {
        setRoles((current) => current.map((item) => (item.name === updated.name ? updated : item)));
        setMessage(`${role} 数据范围已更新为「${DATA_SCOPE_LABELS[scope]}」`);
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const openCreateDepartment = () => {
    setEditingDeptId(null);
    setDeptForm({ name: '', parentId: '', description: '' });
    setDeptDialogOpen(true);
  };

  const openEditDepartment = (item: DepartmentDto) => {
    setEditingDeptId(item.id);
    setDeptForm({ name: item.name, parentId: item.parentId ?? '', description: item.description ?? '' });
    setDeptDialogOpen(true);
  };

  const submitDepartment = () => {
    if (!deptForm.name.trim()) return setMessage('请输入部门名称');
    const payload = { name: deptForm.name.trim(), parentId: deptForm.parentId || null, description: deptForm.description || null };
    const request = editingDeptId
      ? apiClient.patch<DepartmentDto>(`/departments/${editingDeptId}`, payload)
      : apiClient.post<DepartmentDto>('/departments', payload);
    request
      .then((result) => {
        setDepartments((current) => editingDeptId
          ? current.map((item) => (item.id === editingDeptId ? result : item))
          : [...current, result]);
        setDeptDialogOpen(false);
        setMessage(editingDeptId ? '部门信息已更新' : '部门创建成功');
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const removeDepartment = (item: DepartmentDto) => {
    apiClient
      .delete(`/departments/${item.id}`)
      .then(() => {
        setDepartments((current) => current.filter((row) => row.id !== item.id));
        setMessage(`部门「${item.name}」已删除`);
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const changeMyDepartment = (departmentId: string) => {
    apiClient
      .patch('/users/me/department', { departmentId: departmentId || null })
      .then(() => {
        setMessage('所属部门已更新');
        void reload();
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const changePassword = () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage('两次输入的新密码不一致');
      return;
    }
    apiClient
      .post('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      })
      .then(() => {
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setMessage('密码已修改');
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const setupMfa = () => {
    apiClient.post<{ secret: string; uri: string }>('/auth/mfa/setup', {}).then(setMfaSetup).catch((error: Error) => setMessage(error.message));
  };

  const enableMfa = () => {
    apiClient
      .post('/auth/mfa/enable', { code: mfaCode })
      .then(() => {
        setMfaSetup(null);
        setMfaCode('');
        setMessage('MFA 已启用');
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const disableMfa = () => {
    apiClient.post('/auth/mfa/disable', {}).then(() => setMessage('MFA 已关闭')).catch((error: Error) => setMessage(error.message));
  };

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">用户中心</h1>
        <p className="mt-1 text-xs text-slate-500">用户、部门、角色与权限配置</p>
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
            { label: '手机号', value: user?.phone ?? '—' },
            { label: '邮箱', value: user?.email ?? '加载中' },
            { label: '角色', value: user?.role ?? '加载中' },
            { label: 'MFA', value: user?.mfaEnabled ? '已启用' : '未启用' }
          ].map((item) => (
            <div key={item.label} className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm">
              <span className="text-slate-500">{item.label}</span>
              <span className="font-medium text-slate-800">{item.value}</span>
            </div>
          ))}

          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">所属部门</span>
              <select
                value={user?.departmentId ?? ''}
                onChange={(event) => changeMyDepartment(event.target.value)}
                className="max-w-[60%] rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
              >
                <option value="">未分配部门</option>
                {departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 p-3">
            <h2 className="flex items-center gap-2 text-xs font-semibold text-slate-800"><KeyRound size={14} className="text-blue-600" />修改密码</h2>
            <div className="mt-3 space-y-2">
              <input type="password" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm({ ...passwordForm, currentPassword: event.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs outline-none" placeholder="当前密码" />
              <input type="password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs outline-none" placeholder="新密码" />
              <input type="password" value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm({ ...passwordForm, confirmPassword: event.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs outline-none" placeholder="确认新密码" />
              <button type="button" onClick={changePassword} className="w-full cursor-pointer rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white">保存新密码</button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 p-3">
            <h2 className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Smartphone size={14} className="text-blue-600" />多因素验证</h2>
            {mfaSetup ? (
              <div className="mt-3 space-y-2">
                <p className="rounded-lg bg-slate-50 p-2 font-mono text-[10px] break-all text-slate-600">{mfaSetup.secret}</p>
                <input value={mfaCode} onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-center text-xs tracking-widest outline-none" placeholder="输入 6 位验证码" />
                <button type="button" onClick={enableMfa} className="w-full cursor-pointer rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white">确认启用</button>
              </div>
            ) : (
              <button type="button" onClick={user?.mfaEnabled ? disableMfa : setupMfa} className={`mt-3 w-full cursor-pointer rounded-lg py-2 text-xs font-semibold text-white ${user?.mfaEnabled ? 'bg-rose-500' : 'bg-blue-600'}`}>
                {user?.mfaEnabled ? '关闭 MFA' : '设置 MFA'}
              </button>
            )}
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
          {can('user:manage') ? (
            <button type="button" onClick={openCreateUser} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white">
              <UserPlus size={16} /> 新增用户
            </button>
          ) : null}
          {users.map((item) => {
            const protectedUser = item.role === 'super_admin' && user?.role !== 'super_admin';
            const self = item.id === user?.id;
            return (
              <div key={item.id} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">{item.displayName}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] ${item.active ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>{item.active ? '正常' : '已停用'}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{item.phone ?? '—'}</p>
                <p className="mt-1 text-xs text-slate-500">{item.email}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <Building2 size={12} className="text-slate-400" />
                  {item.departmentName ?? departmentName(item.departmentId)}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-slate-500">角色</span>
                  {can('user:manage') ? (
                    <select value={item.role} onChange={(event) => changeRole(item.id, event.target.value as Role)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs">
                      {['super_admin', 'admin', 'manager', 'member', 'viewer'].map((value) => <option key={value}>{value}</option>)}
                    </select>
                  ) : <span className="text-xs font-medium text-slate-800">{item.role}</span>}
                </div>
                {can('user:manage') ? (
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                    <button type="button" disabled={protectedUser} onClick={() => openEditUser(item)} className="cursor-pointer rounded-lg border border-slate-200 py-2 text-[11px] text-slate-600 disabled:opacity-40"><Pencil size={12} className="inline" /> 编辑</button>
                    <button type="button" disabled={protectedUser} onClick={() => resetPassword(item.id)} className="cursor-pointer rounded-lg border border-amber-200 py-2 text-[11px] text-amber-700 disabled:opacity-40"><RotateCcw size={12} className="inline" /> 重置密码</button>
                    <button type="button" disabled={protectedUser || self} onClick={() => toggleActive(item)} className={`cursor-pointer rounded-lg border py-2 text-[11px] disabled:opacity-40 ${item.active ? 'border-rose-200 text-rose-600' : 'border-emerald-200 text-emerald-600'}`}>{item.active ? '停用' : '启用'}</button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}

      {tab === '部门' ? (
        <section className="space-y-3">
          {can('department:manage') ? (
            <button type="button" onClick={openCreateDepartment} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white">
              <UserPlus size={16} /> 新增部门
            </button>
          ) : null}
          {!departments.length ? (
            <p className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center text-xs text-slate-400 shadow-sm">暂无部门</p>
          ) : null}
          {departments.map((item) => {
            const parent = item.parentId ? departments.find((dept) => dept.id === item.parentId)?.name : null;
            const memberCount = users.filter((u) => u.departmentId === item.id).length;
            return (
              <div key={item.id} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800"><Building2 size={14} className="text-blue-600" />{item.name}</p>
                  <span className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] text-slate-500">{memberCount} 人</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">上级部门：{parent ?? '顶级部门'}</p>
                {item.description ? <p className="mt-1 text-xs text-slate-500">{item.description}</p> : null}
                {can('department:manage') ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                    <button type="button" onClick={() => openEditDepartment(item)} className="cursor-pointer rounded-lg border border-slate-200 py-2 text-[11px] text-slate-600"><Pencil size={12} className="inline" /> 编辑</button>
                    <button type="button" onClick={() => removeDepartment(item)} className="cursor-pointer rounded-lg border border-rose-200 py-2 text-[11px] text-rose-600"><Trash2 size={12} className="inline" /> 删除</button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}

      {tab === '角色' ? (
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex gap-2 overflow-x-auto">
            {roles.map((item) => (
              <button key={item.name} type="button" onClick={() => { setRole(item.name); setDraft([...item.permissions]); }} className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium ${role === item.name ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{item.name}</button>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">数据权限范围</p>
            <p className="mt-0.5 text-[10px] text-slate-400">个人 / 当前部门 / 部门及以下 / 全部数据</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DATA_SCOPES.map((scope) => (
                <button
                  key={scope}
                  type="button"
                  disabled={role === 'super_admin' || !can('role:manage')}
                  onClick={() => changeDataScope(scope)}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-50 ${roles.find((item) => item.name === role)?.dataScope === scope ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}
                >
                  {DATA_SCOPE_LABELS[scope]}
                </button>
              ))}
            </div>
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

      {dialogOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-sm" onClick={() => setDialogOpen(false)}>
          <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">{editingId ? '编辑用户' : '新增用户'}</h2>
              <button type="button" onClick={() => setDialogOpen(false)} className="cursor-pointer text-xs text-slate-500">关闭</button>
            </div>
            <div className="mt-4 space-y-3">
              <input value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none" placeholder="姓名" />
              <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value.replace(/\D/g, '').slice(0, 11) })} inputMode="numeric" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none" placeholder="手机号（登录账号）" />
              <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none" placeholder="邮箱" />
              <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as Role })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none">
                {['super_admin', 'admin', 'manager', 'member', 'viewer'].map((value) => <option key={value}>{value}</option>)}
              </select>
              <select value={form.departmentId} onChange={(event) => setForm({ ...form, departmentId: event.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none">
                <option value="">未分配部门</option>
                {departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
              </select>
              {formError ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{formError}</p> : null}
            </div>
            <button type="button" onClick={submitUser} className="mt-5 w-full cursor-pointer rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white">{editingId ? '保存修改' : '创建用户'}</button>
          </div>
        </div>
      ) : null}

      {deptDialogOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-sm" onClick={() => setDeptDialogOpen(false)}>
          <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">{editingDeptId ? '编辑部门' : '新增部门'}</h2>
              <button type="button" onClick={() => setDeptDialogOpen(false)} className="cursor-pointer text-xs text-slate-500">关闭</button>
            </div>
            <div className="mt-4 space-y-3">
              <input value={deptForm.name} onChange={(event) => setDeptForm({ ...deptForm, name: event.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none" placeholder="部门名称" />
              <select value={deptForm.parentId} onChange={(event) => setDeptForm({ ...deptForm, parentId: event.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none">
                <option value="">顶级部门</option>
                {departments.filter((dept) => dept.id !== editingDeptId).map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
              </select>
              <input value={deptForm.description} onChange={(event) => setDeptForm({ ...deptForm, description: event.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none" placeholder="描述（选填）" />
            </div>
            <button type="button" onClick={submitDepartment} className="mt-5 w-full cursor-pointer rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white">{editingDeptId ? '保存修改' : '创建部门'}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
