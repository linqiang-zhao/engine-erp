import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Avatar,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grow,
  InputAdornment,
  MenuItem,
  Select,
  TextField
} from '@mui/material';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';
import { Building2, Check, KeyRound, LogOut, Pencil, RotateCcw, Search, Smartphone, Trash2, UserRound, Users } from 'lucide-react';
import { DATA_SCOPES, DATA_SCOPE_LABELS, DEFAULT_ROLE_DATA_SCOPES, buildDepartmentTree, cropAvatarToCircle, hasFullPermissions, roleNameSchema, showToast, type DataScope, type DepartmentDto, type DepartmentTreeNode, type MeResponse, type PermissionItem, type Role, type RoleDto, type UploadAvatarResponse } from '@erp/shared';
import { apiClient } from '../../api/client';
import { useAuth } from '../../auth/useAuth';

interface UserRow {
  id: string;
  email: string;
  phone?: string | null;
  initialPassword?: string;
  displayName: string;
  avatarUrl?: string | null;
  role: Role;
  dataScope?: DataScope;
  departmentId?: string | null;
  departmentName?: string | null;
  active: boolean;
  mfaEnabled: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export type SettingsTab = '用户管理' | '部门管理' | '角色权限' | '菜单权限' | '按钮权限' | '个人安全';

const ROLE_OPTIONS: Role[] = ['super_admin', 'admin', 'manager', 'member', 'viewer'];
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;

const departmentTreeSlotProps = {
  groupTransition: {
    timeout: { enter: 260, exit: 180 },
    easing: 'cubic-bezier(0.34, 1.2, 0.64, 1)'
  }
};

function loadingIcon(loading: boolean) {
  return loading ? <CircularProgress size={14} color="inherit" /> : null;
}

const dialogSlots = { transition: Grow };
const dialogSlotProps = {
  transition: {
    timeout: { enter: 240, exit: 180 },
    easing: {
      enter: 'cubic-bezier(0.34, 1.2, 0.64, 1)',
      exit: 'cubic-bezier(0.4, 0, 1, 1)'
    }
  }
};

export function SettingsPage({ tab = '用户管理' }: { tab?: SettingsTab }) {
  const { user, can, logout, switchUser, reload } = useAuth();
  const [catalog, setCatalog] = useState<PermissionItem[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role>('admin');
  const [draft, setDraft] = useState<string[]>([]);
  const [form, setForm] = useState({ displayName: '', phone: '', email: '', role: 'viewer' as Role, dataScope: 'SELF' as DataScope, departmentId: '', avatarUrl: '' });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [search, setSearch] = useState({ name: '', phone: '' });
  const [searchDraft, setSearchDraft] = useState({ name: '', phone: '' });
  const [departments, setDepartments] = useState<DepartmentDto[]>([]);
  const [expandedDepts, setExpandedDepts] = useState<Set<string>>(() => new Set());
  const [deptForm, setDeptForm] = useState({ name: '', parentId: '', description: '' });
  const [deptDialogOpen, setDeptDialogOpen] = useState(false);
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const notify = (text: string) => showToast(text, 'success');
  const [matrixDraft, setMatrixDraft] = useState<Record<string, string[]>>({});
  const [savingMatrix, setSavingMatrix] = useState(false);
  const [roleForm, setRoleForm] = useState({ name: '', description: '', dataScope: 'SELF' as DataScope });
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [creatingRole, setCreatingRole] = useState(false);

  useEffect(() => {
    if (can('settings:view')) {
      apiClient.get<PermissionItem[]>('/permissions/catalog').then(setCatalog).catch((error: Error) => console.error(error));
    }
  }, [can]);

  useEffect(() => {
    if (can('role:manage')) {
      apiClient.get<RoleDto[]>('/roles').then((rows) => {
        setRoles(rows);
        const role = rows.find((item) => item.name === selectedRole);
        if (role) setDraft([...role.permissions]);
      }).catch((error: Error) => console.error(error));
    }
  }, [can, selectedRole]);

  useEffect(() => {
    if (can('settings:view')) {
      apiClient.get<DepartmentDto[]>('/departments').then((rows) => {
        setDepartments(rows);
        setExpandedDepts(new Set(rows.map((item) => item.id)));
      }).catch((error: Error) => console.error(error));
    }
  }, [can]);

  useEffect(() => {
    if (can('user:manage')) {
      apiClient.get<UserRow[]>('/users').then(setUsers).catch((error: Error) => console.error(error));
    }
  }, [can]);

  useEffect(() => {
    setMatrixDraft(Object.fromEntries(roles.map((role) => [role.name, [...role.permissions]])));
  }, [roles]);

  const grouped = useMemo(() => ({
    menu: catalog.filter((item) => item.group === 'menu'),
    button: catalog.filter((item) => item.group === 'button'),
    api: catalog.filter((item) => item.group === 'api')
  }), [catalog]);

  const roleOptions = roles.length ? roles.map((item) => item.name) : ROLE_OPTIONS;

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
        notify(`${selectedRole} 权限已保存`);
      })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const openCreateRole = () => {
    setRoleForm({ name: '', description: '', dataScope: 'SELF' });
    setRoleDialogOpen(true);
  };

  const submitRole = async () => {
    if (!roleNameSchema.safeParse(roleForm.name).success) {
      showToast('角色名需以小写字母开头，只能包含小写字母、数字和下划线', 'error');
      return;
    }
    setCreatingRole(true);
    try {
      const created = await apiClient.post<RoleDto>('/roles', {
        name: roleForm.name,
        description: roleForm.description.trim() || undefined,
        dataScope: roleForm.dataScope,
        permissions: []
      });
      setRoles((current) => [...current, created]);
      setSelectedRole(created.name);
      setDraft([]);
      setRoleDialogOpen(false);
      notify(`角色「${created.name}」已创建`);
    } catch (error) {
      showToast((error as Error).message, 'error');
    } finally {
      setCreatingRole(false);
    }
  };

  const canConfigureMatrix = (group: 'menu' | 'button') =>
    can('role:manage') && can(group === 'menu' ? 'menu:manage' : 'button:manage');

  const matrixPermissions = (role: RoleDto) => matrixDraft[role.name] ?? role.permissions;

  const groupCodes = (group: 'menu' | 'button'): Set<string> =>
    new Set(grouped[group].map((item) => item.code));

  const changedMatrixRoles = (group: 'menu' | 'button') => {
    const codes = groupCodes(group);
    return roles.filter((role) =>
      !hasFullPermissions(role.name)
      && [...codes].some((code) => matrixPermissions(role).includes(code) !== role.permissions.includes(code)));
  };

  const matrixSavePermissions = (role: RoleDto, group: 'menu' | 'button') => {
    const codes = groupCodes(group);
    return [
      ...role.permissions.filter((code) => !codes.has(code)),
      ...matrixPermissions(role).filter((code) => codes.has(code))
    ];
  };

  const resetMatrixDraft = () => {
    setMatrixDraft(Object.fromEntries(roles.map((role) => [role.name, [...role.permissions]])));
  };

  const toggleMatrixPermission = (group: 'menu' | 'button', roleName: Role, code: string) => {
    if (hasFullPermissions(roleName) || !canConfigureMatrix(group)) return;
    setMatrixDraft((current) => {
      const permissions = current[roleName] ?? roles.find((role) => role.name === roleName)?.permissions ?? [];
      const next = permissions.includes(code)
        ? permissions.filter((item) => item !== code)
        : [...permissions, code];
      return { ...current, [roleName]: next };
    });
  };

  const saveMatrixPermissions = async (group: 'menu' | 'button') => {
    if (!canConfigureMatrix(group)) return;
    const changed = changedMatrixRoles(group);
    if (!changed.length) {
      showToast('没有待保存的权限变更', 'error');
      return;
    }
    setSavingMatrix(true);
    try {
      let latest = roles;
      for (const role of changed) {
        const updated = await apiClient.put<RoleDto>(`/roles/${role.name}/permissions`, {
          permissions: matrixSavePermissions(role, group)
        });
        latest = latest.map((item) => (item.name === updated.name ? updated : item));
      }
      setRoles(latest);
      setMatrixDraft(Object.fromEntries(latest.map((role) => [role.name, [...role.permissions]])));
      notify(`${group === 'menu' ? '菜单' : '按钮'}权限已保存`);
    } catch (error) {
      showToast((error as Error).message, 'error');
    } finally {
      setSavingMatrix(false);
    }
  };

  const openCreateUser = () => {
    setEditingId(null);
    setForm({ displayName: '', phone: '', email: '', role: 'viewer', dataScope: 'SELF', departmentId: '', avatarUrl: '' });
    setDialogOpen(true);
  };

  const openEditUser = (item: UserRow) => {
    setEditingId(item.id);
    setForm({
      displayName: item.displayName,
      phone: item.phone ?? '',
      email: item.email,
      role: item.role,
      dataScope: item.dataScope ?? 'SELF',
      departmentId: item.departmentId ?? '',
      avatarUrl: item.avatarUrl ?? ''
    });
    setDialogOpen(true);
  };

  const uploadAvatar = async (file: File) => {
    if (!AVATAR_TYPES.includes(file.type as (typeof AVATAR_TYPES)[number])) {
      showToast('头像仅支持 JPG、PNG、WEBP 或 GIF 格式', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('头像文件不能超过 10MB', 'error');
      return;
    }
    setUploadingAvatar(true);
    try {
      const croppedFile = await cropAvatarToCircle(file);
      const dataUrl = await new Promise<string>((resolvePromise, rejectPromise) => {
        const reader = new FileReader();
        reader.onload = () => resolvePromise(String(reader.result));
        reader.onerror = () => rejectPromise(new Error('读取头像失败'));
        reader.readAsDataURL(croppedFile);
      });
      const contentBase64 = dataUrl.split(',')[1] ?? '';
      const result = await apiClient.post<UploadAvatarResponse>('/uploads/avatar', {
        fileName: croppedFile.name,
        mimeType: 'image/png',
        contentBase64
      });
      setForm((current) => ({ ...current, avatarUrl: result.url }));
    } catch (error) {
      showToast((error as Error).message, 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const submitUser = async () => {
    if (!form.displayName.trim()) return showToast('请输入姓名', 'error');
    if (!/^1[3-9]\d{9}$/.test(form.phone)) return showToast('请输入正确的手机号', 'error');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return showToast('请输入正确的邮箱', 'error');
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
      notify(editingId ? '用户信息已更新' : `用户创建成功，初始密码：${result.initialPassword ?? 'Erp@123456'}`);
    } catch (error) {
      showToast((error as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const resetUserPassword = (id: string) => {
    apiClient
      .post<{ id: string; initialPassword: string }>(`/users/${id}/reset-password`, {})
      .then((result) => notify(`密码已重置：${result.initialPassword}`))
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const toggleUserActive = (item: UserRow) => {
    apiClient
      .patch<UserRow>(`/users/${item.id}/active`, { active: !item.active })
      .then((updated) => {
        setUsers((current) => current.map((row) => (row.id === item.id ? { ...row, ...updated } : row)));
        notify(updated.active ? '用户已启用' : '用户已停用');
      })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const changeUserRole = (id: string, role: Role) => {
    apiClient
      .patch(`/users/${id}/role`, { role })
      .then(() => {
        setUsers((current) => current.map((item) => (item.id === id ? { ...item, role } : item)));
        notify('用户角色已更新');
      })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const changeDataScope = (scope: DataScope) => {
    apiClient
      .put<RoleDto>(`/roles/${selectedRole}/data-scope`, { dataScope: scope })
      .then((updated) => {
        setRoles((current) => current.map((item) => (item.name === updated.name ? updated : item)));
        notify(`${selectedRole} 数据范围已更新为「${DATA_SCOPE_LABELS[scope]}」`);
      })
      .catch((error: Error) => showToast(error.message, 'error'));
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

  const submitDepartment = async () => {
    if (!deptForm.name.trim()) return showToast('请输入部门名称', 'error');
    if (editingDeptId && deptForm.parentId === editingDeptId) {
      return showToast('上级部门不能选择自身', 'error');
    }
    try {
      const payload = { name: deptForm.name.trim(), parentId: deptForm.parentId || null, description: deptForm.description || null };
      const result = editingDeptId
        ? await apiClient.patch<DepartmentDto>(`/departments/${editingDeptId}`, payload)
        : await apiClient.post<DepartmentDto>('/departments', payload);
      setDepartments((current) => editingDeptId
        ? current.map((item) => (item.id === editingDeptId ? result : item))
        : [...current, result]);
      setDeptDialogOpen(false);
      notify(editingDeptId ? '部门信息已更新' : '部门创建成功');
    } catch (error) {
      showToast((error as Error).message, 'error');
    }
  };

  const removeDepartment = (item: DepartmentDto) => {
    apiClient
      .delete(`/departments/${item.id}`)
      .then(() => {
        setDepartments((current) => current.filter((row) => row.id !== item.id));
        notify(`部门「${item.name}」已删除`);
      })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const changeMyDepartment = (departmentId: string) => {
    apiClient
      .patch('/users/me/department', { departmentId: departmentId || null })
      .then(() => {
        notify('所属部门已更新');
        void reload();
      })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const changePassword = () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('两次输入的新密码不一致', 'error');
      return;
    }
    apiClient
      .post('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      })
      .then(() => {
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        notify('密码已修改');
      })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const setupMfa = () => {
    apiClient
      .post<{ secret: string; uri: string }>('/auth/mfa/setup', {})
      .then(setMfaSetup)
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const enableMfa = () => {
    apiClient
      .post('/auth/mfa/enable', { code: mfaCode })
      .then(() => {
        setMfaSetup(null);
        setMfaCode('');
        notify('MFA 已启用');
      })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const disableMfa = () => {
    apiClient
      .post('/auth/mfa/disable', {})
      .then(() => notify('MFA 已关闭'))
      .catch((error: Error) => showToast(error.message, 'error'));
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
        {roleOptions.map((role) => <option key={role}>{role}</option>)}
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
          <Button variant="contained" onClick={openCreateUser}>新增用户</Button>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-semibold text-slate-900">用户列表</h2>
            <span className="text-xs text-slate-400">共 {filteredUsers.length} 人</span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <TextField
              size="small"
              placeholder="搜索姓名"
              value={searchDraft.name}
              onChange={(event) => setSearchDraft((current) => ({ ...current, name: event.target.value }))}
              onKeyDown={(event) => { if (event.key === 'Enter') applySearch(); }}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment> } }}
              className="sm:w-44"
            />
            <TextField
              size="small"
              placeholder="搜索手机号"
              slotProps={{
                htmlInput: { maxLength: 11 },
                input: { startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment> }
              }}
              value={searchDraft.phone}
              onChange={(event) => setSearchDraft((current) => ({ ...current, phone: event.target.value.replace(/\D/g, '').slice(0, 11) }))}
              onKeyDown={(event) => { if (event.key === 'Enter') applySearch(); }}
              className="sm:w-44"
            />
            <Button variant="contained" startIcon={<Search size={16} />} onClick={applySearch}>
              搜索
            </Button>
            <Button variant="outlined" onClick={resetSearch}>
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
                <th className="whitespace-nowrap px-4 py-3">数据权限</th>
                <th className="whitespace-nowrap px-4 py-3">状态</th>
                <th className="whitespace-nowrap px-4 py-3">MFA</th>
                {can('user:manage') ? <th className="whitespace-nowrap px-4 py-3">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                    <div className="flex items-center gap-2">
                      <Avatar src={item.avatarUrl || undefined} alt="" sx={{ width: 28, height: 28, fontSize: 12 }}>
                        {item.displayName.slice(0, 1)}
                      </Avatar>
                      <span>{item.displayName}</span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{item.departmentName ?? departmentName(item.departmentId)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{item.phone ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <div className="max-w-[240px] truncate" title={item.email}>{item.email}</div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{renderRoleControl(item)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{DATA_SCOPE_LABELS[item.dataScope ?? 'SELF']}</td>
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
      {hasFullPermissions(selectedRole) ? (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">超级管理员与系统管理员始终拥有全部权限，配置不可修改</p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">角色权限配置</h2>
          <p className="mt-1 text-xs text-slate-500">选择角色后勾选权限，保存后服务端立即生效</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {roles.map((role) => (
            <button key={role.name} type="button" onClick={() => chooseRole(role.name)} className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium ${selectedRole === role.name ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
              {role.name}
            </button>
          ))}
          <Button size="small" variant="outlined" onClick={openCreateRole} disabled={!can('role:manage')}>
            新增角色
          </Button>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        {(['menu', 'button', 'api'] as const).map((group) => (
          <div key={group} className="rounded-xl border border-slate-100 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{group}</p>
            <div className="space-y-2">
              {grouped[group].map((item) => (
                <label key={item.code} className="flex cursor-pointer items-start gap-2 rounded-lg p-2 hover:bg-slate-50">
                  <input type="checkbox" checked={draft.includes(item.code)} disabled={hasFullPermissions(selectedRole)} onChange={() => togglePermission(item.code)} className="mt-0.5 accent-blue-600 disabled:cursor-not-allowed" />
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
            const disabled = hasFullPermissions(selectedRole) || !can('role:manage');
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
      <button type="button" onClick={savePermissions} disabled={!can('role:manage') || hasFullPermissions(selectedRole)} className="mt-5 cursor-pointer rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">保存权限</button>

      <Dialog
        open={roleDialogOpen}
        onClose={() => setRoleDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        slots={dialogSlots}
        slotProps={dialogSlotProps}
        transitionDuration={{ enter: 240, exit: 180 }}
      >
        <DialogTitle>新增角色</DialogTitle>
        <DialogContent>
          <div className="mt-1 space-y-4">
            <TextField
              size="small"
              fullWidth
              label="角色名"
              value={roleForm.name}
              placeholder="例如 project_lead"
              onChange={(event) => setRoleForm({ ...roleForm, name: event.target.value })}
              helperText="小写字母开头，可包含数字和下划线"
            />
            <TextField
              size="small"
              fullWidth
              label="描述"
              value={roleForm.description}
              placeholder="选填"
              onChange={(event) => setRoleForm({ ...roleForm, description: event.target.value })}
            />
            <Select
              size="small"
              fullWidth
              value={roleForm.dataScope}
              onChange={(event) => setRoleForm({ ...roleForm, dataScope: event.target.value as DataScope })}
            >
              {DATA_SCOPES.map((scope) => (
                <MenuItem key={scope} value={scope}>{DATA_SCOPE_LABELS[scope]}</MenuItem>
              ))}
            </Select>
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialogOpen(false)}>取消</Button>
          <Button variant="contained" onClick={() => { void submitRole(); }} disabled={creatingRole}>
            {creatingRole ? '创建中…' : '创建角色'}
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );

  const renderDepartmentItems = (nodes: DepartmentTreeNode[]): ReactNode => nodes.map((node) => {
    const memberCount = users.filter((user) => user.departmentId === node.id).length;
    return (
      <TreeItem
        key={node.id}
        itemId={node.id}
        slotProps={departmentTreeSlotProps}
        label={
          <div className="flex min-w-0 flex-wrap items-center gap-2 py-0.5 text-sm">
            <Building2 size={14} className="shrink-0 text-blue-600" />
            <span className="truncate font-medium text-slate-800">{node.name}</span>
            <span className="shrink-0 text-xs text-slate-400">{memberCount} 人</span>
            {node.description ? <span className="truncate text-xs text-slate-500">{node.description}</span> : null}
            {can('department:manage') ? (
              <span className="ml-auto flex shrink-0 gap-1.5">
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<Pencil size={12} />}
                  onClick={(event) => { event.stopPropagation(); openEditDepartment(node); }}
                  sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 11 }}
                >
                  编辑
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  startIcon={<Trash2 size={12} />}
                  onClick={(event) => { event.stopPropagation(); removeDepartment(node); }}
                  sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 11 }}
                >
                  删除
                </Button>
              </span>
            ) : null}
          </div>
        }
      >
        {renderDepartmentItems(node.children)}
      </TreeItem>
    );
  });

  const renderDepartmentTree = (nodes: DepartmentTreeNode[]) => (
    <SimpleTreeView
      aria-label="部门树"
      expansionTrigger="iconContainer"
      disableSelection
      itemChildrenIndentation={22}
      expandedItems={[...expandedDepts]}
      onExpandedItemsChange={(_event, itemIds) => setExpandedDepts(new Set(itemIds))}
      sx={{
        '& .MuiTreeItem-content': {
          borderRadius: '10px',
          py: 0.25,
          transition: 'background-color 180ms ease, box-shadow 180ms ease'
        },
        '& .MuiTreeItem-label': {
          overflow: 'visible'
        }
      }}
    >
      {renderDepartmentItems(nodes)}
    </SimpleTreeView>
  );

  const renderDepartmentManagement = () => {
    const tree = buildDepartmentTree(departments);
    return (
      <div className="space-y-5">
        {can('department:manage') ? (
          <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900">部门管理</h2>
              <p className="mt-1 text-xs text-slate-500">维护部门树，用户的部门归属决定其数据权限范围</p>
            </div>
            <Button variant="contained" onClick={openCreateDepartment}>新增部门</Button>
          </section>
        ) : null}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
          {tree.length ? renderDepartmentTree(tree) : (
            <p className="px-4 py-6 text-center text-xs text-slate-400">暂无部门，请先新增</p>
          )}
        </section>

        <Dialog
          open={deptDialogOpen}
          onClose={() => setDeptDialogOpen(false)}
          maxWidth="sm"
          fullWidth
          slots={dialogSlots}
          slotProps={dialogSlotProps}
          transitionDuration={{ enter: 240, exit: 180 }}
        >
          <DialogTitle>{editingDeptId ? '编辑部门' : '新增部门'}</DialogTitle>
          <DialogContent>
            <div className="mt-1 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">部门名称</span>
                <TextField size="small" fullWidth value={deptForm.name} onChange={(event) => setDeptForm({ ...deptForm, name: event.target.value })} placeholder="请输入部门名称" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">上级部门</span>
                <Select
                  size="small"
                  fullWidth
                  displayEmpty
                  value={deptForm.parentId || ''}
                  onChange={(event) => setDeptForm({ ...deptForm, parentId: String(event.target.value) })}
                >
                  <MenuItem value="">不选择则为顶级部门</MenuItem>
                  {departments.filter((dept) => dept.id !== editingDeptId).map((dept) => (
                    <MenuItem key={dept.id} value={dept.id}>{dept.name}</MenuItem>
                  ))}
                </Select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">描述</span>
                <TextField size="small" fullWidth value={deptForm.description ?? ''} onChange={(event) => setDeptForm({ ...deptForm, description: event.target.value })} placeholder="选填" />
              </label>
            </div>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeptDialogOpen(false)}>取消</Button>
            <Button variant="contained" onClick={submitDepartment}>{editingDeptId ? '保存修改' : '创建部门'}</Button>
          </DialogActions>
        </Dialog>
      </div>
    );
  };

  const renderMatrix = (group: 'menu' | 'button') => {
    const editable = canConfigureMatrix(group);
    const changed = changedMatrixRoles(group);
    const label = group === 'menu' ? '菜单' : '按钮';
    return (
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{label}权限矩阵</h2>
            <p className="mt-1 text-xs text-slate-500">勾选需要授予的角色权限，保存后服务端立即生效</p>
          </div>
          <div className="flex gap-2">
            <Button size="small" variant="outlined" onClick={resetMatrixDraft} disabled={!editable || changed.length === 0 || savingMatrix}>
              还原修改
            </Button>
            <Button
              size="small"
              variant="contained"
              onClick={() => { void saveMatrixPermissions(group); }}
              disabled={!editable || changed.length === 0 || savingMatrix}
            >
              {savingMatrix ? '保存中…' : '保存配置'}
            </Button>
          </div>
        </div>
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          超级管理员与系统管理员始终拥有全部权限，配置不可修改
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3">权限项</th>
                {roles.map((role) => (
                  <th key={role.name} className="px-4 py-3 text-center">
                    <span>{role.name}</span>
                    {hasFullPermissions(role.name) ? <span className="ml-1 text-[10px] text-slate-400">全权限</span> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grouped[group].map((item) => (
                <tr key={item.code} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <span className="font-medium text-slate-800">{item.label}</span>
                    <span className="ml-2 font-mono text-[10px] text-slate-400">{item.code}</span>
                  </td>
                  {roles.map((role) => {
                    const locked = hasFullPermissions(role.name) || !editable;
                    return (
                      <td key={role.name} className="px-4 py-2 text-center">
                        <Checkbox
                          size="small"
                          checked={matrixPermissions(role).includes(item.code)}
                          disabled={locked}
                          onChange={() => toggleMatrixPermission(group, role.name, item.code)}
                          slotProps={{ input: { 'aria-label': `${role.name} ${item.label}` } }}
                          title={locked ? '当前角色或账号不可修改' : `${role.name} · ${item.label}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-5">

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
                  size="small"
                  displayEmpty
                  value={user?.departmentId ?? ''}
                  onChange={(event) => changeMyDepartment(String(event.target.value))}
                  sx={{ flex: 1 }}
                >
                  <MenuItem value="">未分配部门</MenuItem>
                  {departments.map((dept) => (
                    <MenuItem key={dept.id} value={dept.id}>{dept.name}</MenuItem>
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

      <Dialog
        open={dialogOpen}
        onClose={() => { if (!submitting) setDialogOpen(false); }}
        maxWidth="sm"
        fullWidth
        slots={dialogSlots}
        slotProps={dialogSlotProps}
        transitionDuration={{ enter: 240, exit: 180 }}
      >
        <DialogTitle>{editingId ? '编辑用户' : '新增用户'}</DialogTitle>
        <DialogContent>
          <p className="mt-1 text-xs text-slate-500">
            {editingId ? '修改用户资料与角色' : '手机号将作为登录账号，初始密码由系统生成'}
          </p>
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <Avatar src={form.avatarUrl || undefined} alt="头像预览" sx={{ width: 56, height: 56 }}>
                {form.displayName.trim().slice(0, 1) || '用'}
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-700">用户头像</p>
                <p className="mt-0.5 text-[11px] text-slate-400">支持 JPG、PNG、WEBP、GIF，最大 10MB</p>
              </div>
              <Button
                component="label"
                size="small"
                variant="outlined"
                disabled={uploadingAvatar || submitting}
              >
                {uploadingAvatar ? '上传中…' : '上传头像'}
                <input
                  hidden
                  type="file"
                  accept={AVATAR_TYPES.join(',')}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadAvatar(file);
                    event.target.value = '';
                  }}
                />
              </Button>
              {form.avatarUrl ? (
                <Button size="small" onClick={() => setForm((current) => ({ ...current, avatarUrl: '' }))}>
                  移除
                </Button>
              ) : null}
            </div>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">姓名</span>
              <TextField size="small" fullWidth value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} placeholder="请输入姓名" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">手机号（登录账号）</span>
              <TextField size="small" fullWidth slotProps={{ htmlInput: { maxLength: 11 } }} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value.replace(/\D/g, '').slice(0, 11) })} placeholder="请输入手机号" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">邮箱</span>
              <TextField size="small" fullWidth value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="请输入邮箱" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">所属部门</span>
              <Select size="small" fullWidth displayEmpty value={form.departmentId || ''} onChange={(event) => setForm({ ...form, departmentId: String(event.target.value) })}>
                <MenuItem value="">未分配部门</MenuItem>
                {departments.map((dept) => (
                  <MenuItem key={dept.id} value={dept.id}>{dept.name}</MenuItem>
                ))}
              </Select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">角色</span>
              <Select
                size="small"
                fullWidth
                value={form.role}
                onChange={(event) => {
                  const nextRole = event.target.value as Role;
                  const defaultScope = DEFAULT_ROLE_DATA_SCOPES[nextRole as keyof typeof DEFAULT_ROLE_DATA_SCOPES] ?? 'SELF';
                  setForm({ ...form, role: nextRole, dataScope: hasFullPermissions(nextRole) ? 'ALL' : defaultScope });
                }}
              >
                {roleOptions.map((role) => (
                  <MenuItem key={role} value={role}>{role}</MenuItem>
                ))}
              </Select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">数据权限</span>
              <Select
                size="small"
                fullWidth
                value={hasFullPermissions(form.role) ? 'ALL' : form.dataScope}
                disabled={hasFullPermissions(form.role)}
                onChange={(event) => setForm({ ...form, dataScope: event.target.value as DataScope })}
              >
                {DATA_SCOPES.map((scope) => (
                  <MenuItem key={scope} value={scope}>{DATA_SCOPE_LABELS[scope]}</MenuItem>
                ))}
              </Select>
              {hasFullPermissions(form.role) ? (
                <span className="mt-1 block text-[11px] text-slate-400">管理员与超级管理员始终拥有全部部门数据</span>
              ) : null}
            </label>
          </div>
        </DialogContent>
        <DialogActions>
          <Button disabled={submitting} onClick={() => setDialogOpen(false)}>取消</Button>
          <Button variant="contained" disabled={submitting} startIcon={loadingIcon(submitting)} onClick={submitUser}>
            {editingId ? '保存修改' : '创建用户'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
