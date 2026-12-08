import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Modal, Select } from '@douyinfe/semi-ui';
import { IconSearch } from '@douyinfe/semi-icons';
import { Building2, Check, KeyRound, LogOut, Pencil, RotateCcw, ShieldCheck, Smartphone, Trash2, UserRound, Users } from 'lucide-react';
import { DATA_SCOPES, DATA_SCOPE_LABELS, type DataScope, type DepartmentDto, type MeResponse, type PermissionItem, type Role, type RoleDto } from '@erp/shared';
import { apiClient } from '../../api/client';
import { useAuth } from '../../auth/useAuth';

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
  createdAt: string;
}

export type SettingsTab = '用户管理' | '部门管理' | '角色权限' | '菜单权限' | '按钮权限' | '个人安全';

const ROLE_OPTIONS: Role[] = ['super_admin', 'admin', 'manager', 'member', 'viewer'];

export function SettingsPage({ tab = '用户管理' }: { tab?: SettingsTab }) {
  const { user, can, logout, switchUser, reload } = useAuth();
  const [catalog, setCatalog] = useState<PermissionItem[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role>('admin');
  const [draft, setDraft] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ displayName: '', phone: '', email: '', role: 'viewer' as Role, departmentId: '' });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState({ name: '', phone: '' });
  const [searchDraft, setSearchDraft] = useState({ name: '', phone: '' });
  const [departments, setDepartments] = useState<DepartmentDto[]>([]);
  const [deptForm, setDeptForm] = useState({ name: '', parentId: '', description: '' });
  const [deptDialogOpen, setDeptDialogOpen] = useState(false);
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [deptError, setDeptError] = useState('');
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  useEffect(() => {
    apiClient.get<PermissionItem[]>('/permissions/catalog').then(setCatalog).catch((error: Error) => console.error(error));
    apiClient.get<RoleDto[]>('/roles').then((rows) => {
      setRoles(rows);
      const role = rows.find((item) => item.name === selectedRole);
      if (role) setDraft([...role.permissions]);
    }).catch((error: Error) => console.error(error));
  }, [selectedRole]);

  useEffect(() => {
    apiClient.get<DepartmentDto[]>('/departments').then(setDepartments).catch((error: Error) => console.error(error));
  }, []);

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

  const filteredUsers = useMemo(() => {
    const name = search.name.trim().toLowerCase();
    const phone = search.phone.trim();
    if (!name && !phone) return users;
    return users.filter((item) => {
      const matchName = !name || item.displayName.toLowerCase().includes(name);
      const matchPhone = !phone || (item.phone ?? '').includes(phone);
      return matchName && matchPhone;
    });
  }, [users, search]);

  const applySearch = () => setSearch({ ...searchDraft });

  const resetSearch = () => {
    setSearchDraft({ name: '', phone: '' });
    setSearch({ name: '', phone: '' });
  };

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

  const submitUser = async () => {
    if (!form.displayName.trim()) return setFormError('请输入姓名');
    if (!/^1[3-9]\d{9}$/.test(form.phone)) return setFormError('请输入正确的手机号');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setFormError('请输入正确的邮箱');
    setFormError('');
    setSubmitting(true);
    try {
      const payload = { ...form, departmentId: form.departmentId || null };
      const result = editingId
        ? await apiClient.patch<UserRow>(`/users/${editingId}`, payload)
        : await apiClient.post<UserRow>('/users', payload);
      setUsers((current) => editingId
        ? current.map((item) => (item.id === editingId ? { ...item, ...result } : item))
        : [...current, result]);
      setDialogOpen(false);
      setMessage(editingId ? '用户信息已更新' : `用户创建成功，初始密码：${result.initialPassword ?? 'Erp@123456'}`);
    } catch (error) {
      setFormError((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetUserPassword = (id: string) => {
    apiClient
      .post<{ id: string; initialPassword: string }>(`/users/${id}/reset-password`, {})
      .then((result) => setMessage(`密码已重置：${result.initialPassword}`))
      .catch((error: Error) => setMessage(error.message));
  };

  const toggleUserActive = (item: UserRow) => {
    apiClient
      .patch<UserRow>(`/users/${item.id}/active`, { active: !item.active })
      .then((updated) => {
        setUsers((current) => current.map((row) => (row.id === item.id ? { ...row, ...updated } : row)));
        setMessage(updated.active ? '用户已启用' : '用户已停用');
      })
      .catch((error: Error) => setMessage(error.message));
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

  const changeDataScope = (scope: DataScope) => {
    apiClient
      .put<RoleDto>(`/roles/${selectedRole}/data-scope`, { dataScope: scope })
      .then((updated) => {
        setRoles((current) => current.map((item) => (item.name === updated.name ? updated : item)));
        setMessage(`${selectedRole} 数据范围已更新为「${DATA_SCOPE_LABELS[scope]}」`);
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const openCreateDepartment = () => {
    setEditingDeptId(null);
    setDeptForm({ name: '', parentId: '', description: '' });
    setDeptError('');
    setDeptDialogOpen(true);
  };

  const openEditDepartment = (item: DepartmentDto) => {
    setEditingDeptId(item.id);
    setDeptForm({ name: item.name, parentId: item.parentId ?? '', description: item.description ?? '' });
    setDeptError('');
    setDeptDialogOpen(true);
  };

  const submitDepartment = async () => {
    if (!deptForm.name.trim()) return setDeptError('请输入部门名称');
    if (editingDeptId && deptForm.parentId === editingDeptId) {
      return setDeptError('上级部门不能选择自身');
    }
    setDeptError('');
    try {
      const payload = { name: deptForm.name.trim(), parentId: deptForm.parentId || null, description: deptForm.description || null };
      const result = editingDeptId
        ? await apiClient.patch<DepartmentDto>(`/departments/${editingDeptId}`, payload)
        : await apiClient.post<DepartmentDto>('/departments', payload);
      setDepartments((current) => editingDeptId
        ? current.map((item) => (item.id === editingDeptId ? result : item))
        : [...current, result]);
      setDeptDialogOpen(false);
      setMessage(editingDeptId ? '部门信息已更新' : '部门创建成功');
    } catch (error) {
      setDeptError((error as Error).message);
    }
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
    apiClient
      .post<{ secret: string; uri: string }>('/auth/mfa/setup', {})
      .then(setMfaSetup)
      .catch((error: Error) => setMessage(error.message));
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
    apiClient
      .post('/auth/mfa/disable', {})
      .then(() => setMessage('MFA 已关闭'))
      .catch((error: Error) => setMessage(error.message));
  };

  const togglePermission = (code: string) => {
    setDraft((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  };

  const renderStatusBadge = (item: UserRow) => (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] ${item.active ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
      {item.active ? '正常' : '已停用'}
    </span>
  );

  const departmentName = (id: string | null | undefined) =>
    id ? (departments.find((dept) => dept.id === id)?.name ?? '—') : '—';

  const renderRoleControl = (item: UserRow) => (
    can('user:manage') ? (
      <select
        value={item.role}
        onChange={(event) => changeUserRole(item.id, event.target.value as Role)}
        className="w-full max-w-[11rem] cursor-pointer rounded-lg border border-slate-200 px-2 py-1.5 text-xs sm:w-auto"
      >
        {ROLE_OPTIONS.map((role) => <option key={role}>{role}</option>)}
      </select>
    ) : <span className="text-slate-600">{item.role}</span>
  );

  const renderUserActions = (item: UserRow) => {
    if (!can('user:manage')) return null;
    const protectedUser = item.role === 'super_admin' && user?.role !== 'super_admin';
    const self = item.id === user?.id;
    return (
      <>
        <button type="button" disabled={protectedUser} onClick={() => openEditUser(item)} className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] text-slate-600 hover:bg-slate-50 disabled:opacity-40">
          <Pencil size={12} className="inline" /> 编辑
        </button>
        <button type="button" disabled={protectedUser} onClick={() => resetUserPassword(item.id)} className="cursor-pointer whitespace-nowrap rounded-lg border border-amber-200 px-2 py-1.5 text-[11px] text-amber-700 hover:bg-amber-50 disabled:opacity-40">
          <RotateCcw size={12} className="inline" /> 重置密码
        </button>
        <button type="button" disabled={protectedUser || self} onClick={() => toggleUserActive(item)} className={`cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1.5 text-[11px] disabled:opacity-40 ${item.active ? 'border-rose-200 text-rose-600 hover:bg-rose-50' : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'}`}>
          {item.active ? '停用' : '启用'}
        </button>
      </>
    );
  };

  const renderUserManagement = () => (
    <div className="space-y-5">
      {can('user:manage') ? (
        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">用户管理</h2>
            <p className="mt-1 text-xs text-slate-500">创建用户时使用手机号作为登录账号</p>
          </div>
          <Button type="primary" theme="solid" onClick={openCreateUser}>新增用户</Button>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-semibold text-slate-900">用户列表</h2>
            <span className="text-xs text-slate-400">共 {filteredUsers.length} 人</span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <Input
              prefix={<IconSearch />}
              placeholder="搜索姓名"
              showClear
              value={searchDraft.name}
              onChange={(value) => setSearchDraft((current) => ({ ...current, name: value }))}
              onEnterPress={applySearch}
              className="sm:w-44"
            />
            <Input
              prefix={<IconSearch />}
              placeholder="搜索手机号"
              showClear
              maxLength={11}
              value={searchDraft.phone}
              onChange={(value) => setSearchDraft((current) => ({ ...current, phone: value.replace(/\D/g, '').slice(0, 11) }))}
              onEnterPress={applySearch}
              className="sm:w-44"
            />
            <Button type="primary" theme="solid" icon={<IconSearch />} onClick={applySearch}>
              搜索
            </Button>
            <Button type="secondary" theme="light" onClick={resetSearch}>
              重置
            </Button>
          </div>
        </div>

        <div className="hidden overflow-x-auto rounded-xl border border-slate-100 xl:block">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">姓名</th>
                <th className="whitespace-nowrap px-4 py-3">部门</th>
                <th className="whitespace-nowrap px-4 py-3">手机号</th>
                <th className="whitespace-nowrap px-4 py-3">邮箱</th>
                <th className="whitespace-nowrap px-4 py-3">角色</th>
                <th className="whitespace-nowrap px-4 py-3">状态</th>
                <th className="whitespace-nowrap px-4 py-3">MFA</th>
                {can('user:manage') ? <th className="whitespace-nowrap px-4 py-3">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{item.displayName}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{item.departmentName ?? departmentName(item.departmentId)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{item.phone ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <div className="max-w-[240px] truncate" title={item.email}>{item.email}</div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{renderRoleControl(item)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{renderStatusBadge(item)}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {item.mfaEnabled ? <Check size={15} className="text-emerald-500" /> : <span className="text-xs text-slate-400">未启用</span>}
                  </td>
                  {can('user:manage') ? (
                    <td className="px-4 py-3">
                      <div className="flex min-w-[220px] flex-wrap gap-1.5">{renderUserActions(item)}</div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 xl:hidden">
          {filteredUsers.map((item) => (
            <article key={item.id} className="rounded-xl border border-slate-100 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">{item.displayName}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    <span className="mr-2 inline-block w-10 shrink-0 text-slate-400">部门</span>
                    <span className="whitespace-nowrap">{item.departmentName ?? departmentName(item.departmentId)}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    <span className="mr-2 inline-block w-10 shrink-0 text-slate-400">手机号</span>
                    <span className="whitespace-nowrap">{item.phone ?? '—'}</span>
                  </p>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    <span className="mr-2 inline-block w-10 shrink-0 text-slate-400">邮箱</span>{item.email}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {renderStatusBadge(item)}
                  <span className="inline-flex items-center whitespace-nowrap rounded-full bg-slate-50 px-2 py-0.5 text-[11px] text-slate-500">
                    MFA {item.mfaEnabled ? '已启用' : '未启用'}
                  </span>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <span className="shrink-0 text-xs text-slate-400">角色</span>
                  {renderRoleControl(item)}
                </div>
                {can('user:manage') ? (
                  <div className="flex flex-wrap gap-2">{renderUserActions(item)}</div>
                ) : null}
              </div>
            </article>
          ))}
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
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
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
      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
        <span className="text-sm font-medium text-slate-700">数据权限范围</span>
        <span className="text-xs text-slate-400">该角色可见的数据范围（个人 / 当前部门 / 部门及以下 / 全部数据）</span>
        <div className="ml-auto flex gap-2">
          {DATA_SCOPES.map((scope) => {
            const current = roles.find((item) => item.name === selectedRole)?.dataScope;
            const disabled = selectedRole === 'super_admin' || !can('role:manage');
            return (
              <button
                key={scope}
                type="button"
                disabled={disabled}
                onClick={() => changeDataScope(scope)}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50 ${current === scope ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}
              >
                {DATA_SCOPE_LABELS[scope]}
              </button>
            );
          })}
        </div>
      </div>
      <button type="button" onClick={savePermissions} disabled={!can('role:manage')} className="mt-5 cursor-pointer rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">保存权限</button>
    </section>
  );

  const renderDepartmentManagement = () => {
    const parentName = (id: string | null) => (id ? (departments.find((dept) => dept.id === id)?.name ?? '—') : '—');
    return (
      <div className="space-y-5">
        {can('department:manage') ? (
          <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900">部门管理</h2>
              <p className="mt-1 text-xs text-slate-500">维护部门树，用户的部门归属决定其数据权限范围</p>
            </div>
            <Button type="primary" theme="solid" onClick={openCreateDepartment}>新增部门</Button>
          </section>
        ) : null}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">部门名称</th>
                  <th className="whitespace-nowrap px-4 py-3">上级部门</th>
                  <th className="whitespace-nowrap px-4 py-3">描述</th>
                  <th className="whitespace-nowrap px-4 py-3">人数</th>
                  {can('department:manage') ? <th className="whitespace-nowrap px-4 py-3">操作</th> : null}
                </tr>
              </thead>
              <tbody>
                {departments.map((item) => (
                  <tr key={item.id} className="border-t border-slate-100">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{item.name}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{parentName(item.parentId)}</td>
                    <td className="px-4 py-3 text-slate-600">{item.description ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{users.filter((u) => u.departmentId === item.id).length}</td>
                    {can('department:manage') ? (
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => openEditDepartment(item)} className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] text-slate-600 hover:bg-slate-50">
                            <Pencil size={12} className="inline" /> 编辑
                          </button>
                          <button type="button" onClick={() => removeDepartment(item)} className="cursor-pointer whitespace-nowrap rounded-lg border border-rose-200 px-2 py-1.5 text-[11px] text-rose-600 hover:bg-rose-50">
                            <Trash2 size={12} className="inline" /> 删除
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
                {!departments.length ? (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-xs text-slate-400">暂无部门，请先新增</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <Modal
          title={editingDeptId ? '编辑部门' : '新增部门'}
          visible={deptDialogOpen}
          onCancel={() => setDeptDialogOpen(false)}
          width={480}
          footer={
            <>
              <Button type="secondary" theme="light" onClick={() => setDeptDialogOpen(false)}>取消</Button>
              <Button type="primary" theme="solid" onClick={submitDepartment}>{editingDeptId ? '保存修改' : '创建部门'}</Button>
            </>
          }
        >
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">部门名称</span>
              <Input value={deptForm.name} onChange={(value) => setDeptForm({ ...deptForm, name: value })} placeholder="请输入部门名称" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">上级部门</span>
              <Select
                value={deptForm.parentId || undefined}
                placeholder="不选择则为顶级部门"
                onChange={(value) => setDeptForm({ ...deptForm, parentId: (value as string) ?? '' })}
                className="w-full"
              >
                {departments.filter((dept) => dept.id !== editingDeptId).map((dept) => (
                  <Select.Option key={dept.id} value={dept.id}>{dept.name}</Select.Option>
                ))}
              </Select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">描述</span>
              <Input value={deptForm.description ?? ''} onChange={(value) => setDeptForm({ ...deptForm, description: value })} placeholder="选填" />
            </label>
            {deptError ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{deptError}</p> : null}
          </div>
        </Modal>
      </div>
    );
  };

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
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-slate-900">用户中心</h1>
            <p className="mt-1 text-sm text-slate-500">用户、部门、角色与权限统一管理</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500"><ShieldCheck size={16} className="text-blue-600" /> RBAC 权限模型</div>
        </div>
      </section>

      {message ? <p className="rounded-xl bg-blue-50 px-4 py-2 text-xs text-blue-700">{message}</p> : null}

      {tab === '用户管理' ? renderUserManagement() : null}
      {tab === '部门管理' ? renderDepartmentManagement() : null}
      {tab === '角色权限' ? renderRolePermissions() : null}
      {tab === '菜单权限' ? renderMatrix('menu') : null}
      {tab === '按钮权限' ? renderMatrix('button') : null}
      {tab === '个人安全' ? (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
          <div className="flex items-center gap-3"><KeyRound className="text-blue-600" size={20} /><h2 className="text-base font-semibold text-slate-900">当前账号</h2></div>
          <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">姓名</p><p className="mt-1 break-all font-medium text-slate-800">{user?.displayName ?? '加载中'}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">邮箱</p><p className="mt-1 break-all font-medium text-slate-800">{user?.email ?? '加载中'}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">角色</p><p className="mt-1 font-medium text-slate-800">{user?.role ?? '加载中'}</p></div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">所属部门</p>
              <div className="mt-1 flex items-center gap-2">
                <Building2 size={14} className="shrink-0 text-slate-400" />
                <Select
                  value={user?.departmentId ?? undefined}
                  placeholder="未分配部门"
                  onChange={(value) => changeMyDepartment((value as string) ?? '')}
                  className="flex-1"
                  size="small"
                >
                  {departments.map((dept) => (
                    <Select.Option key={dept.id} value={dept.id}>{dept.name}</Select.Option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">MFA</p><p className="mt-1 font-medium text-slate-800">{user?.mfaEnabled ? '已启用' : '未启用'}</p></div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(user?.permissions ?? []).map((permission) => <span key={permission} className="rounded-full bg-blue-50 px-2 py-1 font-mono text-[10px] text-blue-700">{permission}</span>)}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><KeyRound size={15} className="text-blue-600" /> 修改密码</h3>
              <div className="mt-3 space-y-2">
                <input type="password" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm({ ...passwordForm, currentPassword: event.target.value })} className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs outline-none" placeholder="当前密码" />
                <input type="password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })} className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs outline-none" placeholder="新密码" />
                <input type="password" value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm({ ...passwordForm, confirmPassword: event.target.value })} className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs outline-none" placeholder="确认新密码" />
                <button type="button" onClick={changePassword} className="w-full cursor-pointer rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white">保存新密码</button>
              </div>
            </div>
            <div className="rounded-xl border border-slate-100 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Smartphone size={15} className="text-blue-600" /> 多因素验证</h3>
              <p className="mt-2 text-xs text-slate-500">当前状态：{user?.mfaEnabled ? '已启用' : '未启用'}</p>
              {mfaSetup ? (
                <div className="mt-3 space-y-2">
                  <p className="rounded-lg bg-slate-50 p-2 font-mono text-[10px] break-all text-slate-600">{mfaSetup.secret}</p>
                  <input value={mfaCode} onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-center text-xs tracking-widest outline-none" placeholder="输入 6 位验证码" />
                  <button type="button" onClick={enableMfa} className="w-full cursor-pointer rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white">确认启用</button>
                </div>
              ) : (
                <button type="button" onClick={user?.mfaEnabled ? disableMfa : setupMfa} className={`mt-3 w-full cursor-pointer rounded-lg py-2 text-xs font-semibold text-white ${user?.mfaEnabled ? 'bg-rose-500' : 'bg-blue-600'}`}>
                  {user?.mfaEnabled ? '关闭 MFA' : '设置 MFA'}
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={switchUser} className="flex cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100">
              <UserRound size={16} /> 切换用户
            </button>
            <button type="button" onClick={logout} className="flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-100">
              <LogOut size={16} /> 退出登录
            </button>
          </div>
        </section>
      ) : null}

      <Modal
        title={editingId ? '编辑用户' : '新增用户'}
        visible={dialogOpen}
        onCancel={() => setDialogOpen(false)}
        maskClosable={!submitting}
        closeOnEsc={!submitting}
        width={480}
        footer={
          <>
            <Button type="secondary" theme="light" disabled={submitting} onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button type="primary" theme="solid" loading={submitting} onClick={submitUser}>
              {editingId ? '保存修改' : '创建用户'}
            </Button>
          </>
        }
      >
        <p className="mt-1 text-xs text-slate-500">
          {editingId ? '修改用户资料与角色' : '手机号将作为登录账号，初始密码由系统生成'}
        </p>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">姓名</span>
            <Input
              value={form.displayName}
              onChange={(value) => setForm({ ...form, displayName: value })}
              placeholder="请输入姓名"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">手机号（登录账号）</span>
            <Input
              maxLength={11}
              value={form.phone}
              onChange={(value) => setForm({ ...form, phone: value.replace(/\D/g, '').slice(0, 11) })}
              placeholder="请输入手机号"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">邮箱</span>
            <Input
              value={form.email}
              onChange={(value) => setForm({ ...form, email: value })}
              placeholder="请输入邮箱"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">所属部门</span>
            <Select
              value={form.departmentId || undefined}
              placeholder="未分配部门"
              onChange={(value) => setForm({ ...form, departmentId: (value as string) ?? '' })}
              className="w-full"
            >
              {departments.map((dept) => (
                <Select.Option key={dept.id} value={dept.id}>{dept.name}</Select.Option>
              ))}
            </Select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">角色</span>
            <Select
              value={form.role}
              onChange={(value) => setForm({ ...form, role: value as Role })}
              className="w-full"
            >
              {ROLE_OPTIONS.map((role) => (
                <Select.Option key={role} value={role}>{role}</Select.Option>
              ))}
            </Select>
          </label>
          {formError ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{formError}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
