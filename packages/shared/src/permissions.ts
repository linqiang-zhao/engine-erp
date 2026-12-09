import { z } from 'zod';

/** 内置角色。自定义角色以字符串形式存储在 roles 表中。 */
export const ROLES = ['super_admin', 'admin', 'manager', 'member', 'viewer'] as const;
export type BuiltInRole = (typeof ROLES)[number];
export type Role = string;

export const roleNameSchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]{1,31}$/, '角色名需以小写字母开头，只能包含小写字母、数字和下划线');

export const PERMISSIONS = {
  PROJECT_VIEW: 'project:view',
  PROJECT_CREATE: 'project:create',
  PROJECT_UPDATE: 'project:update',
  PROJECT_DELETE: 'project:delete',
  BOARD_VIEW: 'board:view',
  TASK_CREATE: 'task:create',
  TASK_UPDATE: 'task:update',
  TASK_MOVE: 'task:move',
  APPROVAL_VIEW: 'approval:view',
  APPROVAL_CREATE: 'approval:create',
  APPROVAL_DECIDE: 'approval:decide',
  REPORT_VIEW: 'report:view',
  REPORT_EXPORT: 'report:export',
  HOST_VIEW: 'host:view',
  HOST_CONFIGURE: 'host:configure',
  BACKUP_RUN: 'backup:run',
  BACKUP_RESTORE: 'backup:restore',
  REMOTE_TOGGLE: 'remote:toggle',
  AUDIT_VIEW: 'audit:view',
  USER_MANAGE: 'user:manage',
  DEPARTMENT_MANAGE: 'department:manage',
  SETTINGS_VIEW: 'settings:view',
  ROLE_MANAGE: 'role:manage',
  MENU_MANAGE: 'menu:manage',
  BUTTON_MANAGE: 'button:manage',
  OA_VIEW: 'oa:view',
  OA_FORM_MANAGE: 'oa:form:manage',
  OA_SUBMIT: 'oa:submit',
  OA_APPROVE: 'oa:approve'
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<BuiltInRole, readonly Permission[]> = {
  super_admin: Object.values(PERMISSIONS),
  admin: Object.values(PERMISSIONS),
  manager: [
    PERMISSIONS.PROJECT_VIEW,
    PERMISSIONS.PROJECT_CREATE,
    PERMISSIONS.PROJECT_UPDATE,
    PERMISSIONS.BOARD_VIEW,
    PERMISSIONS.TASK_CREATE,
    PERMISSIONS.TASK_UPDATE,
    PERMISSIONS.TASK_MOVE,
    PERMISSIONS.APPROVAL_VIEW,
    PERMISSIONS.APPROVAL_CREATE,
    PERMISSIONS.APPROVAL_DECIDE,
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.REPORT_EXPORT,
    PERMISSIONS.HOST_VIEW,
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.OA_VIEW,
    PERMISSIONS.OA_SUBMIT,
    PERMISSIONS.OA_APPROVE
  ],
  member: [
    PERMISSIONS.PROJECT_VIEW,
    PERMISSIONS.BOARD_VIEW,
    PERMISSIONS.TASK_CREATE,
    PERMISSIONS.TASK_UPDATE,
    PERMISSIONS.TASK_MOVE,
    PERMISSIONS.APPROVAL_VIEW,
    PERMISSIONS.APPROVAL_CREATE,
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.OA_VIEW,
    PERMISSIONS.OA_SUBMIT
  ],
  viewer: [
    PERMISSIONS.PROJECT_VIEW,
    PERMISSIONS.BOARD_VIEW,
    PERMISSIONS.APPROVAL_VIEW,
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.OA_VIEW
  ]
};

export interface PermissionItem {
  code: Permission;
  label: string;
  group: 'menu' | 'button' | 'api';
  description: string;
}

export const PERMISSION_CATALOG: readonly PermissionItem[] = [
  { code: PERMISSIONS.PROJECT_VIEW, label: '查看项目', group: 'menu', description: '访问项目与看板数据' },
  { code: PERMISSIONS.BOARD_VIEW, label: '项目看板', group: 'menu', description: '查看项目看板页面' },
  { code: PERMISSIONS.APPROVAL_VIEW, label: '审批中心', group: 'menu', description: '查看审批中心页面' },
  { code: PERMISSIONS.REPORT_VIEW, label: '报表中心', group: 'menu', description: '查看报表中心页面' },
  { code: PERMISSIONS.HOST_VIEW, label: '主机控制台', group: 'menu', description: '查看主机运行状态' },
  { code: PERMISSIONS.SETTINGS_VIEW, label: '用户中心', group: 'menu', description: '访问用户中心与个人设置' },
  { code: PERMISSIONS.OA_VIEW, label: 'OA 办公', group: 'menu', description: '访问 OA 办公与动态表单' },
  { code: PERMISSIONS.PROJECT_CREATE, label: '新建项目', group: 'button', description: '创建项目' },
  { code: PERMISSIONS.PROJECT_UPDATE, label: '编辑项目', group: 'button', description: '修改项目信息' },
  { code: PERMISSIONS.PROJECT_DELETE, label: '删除项目', group: 'button', description: '删除项目' },
  { code: PERMISSIONS.TASK_CREATE, label: '新建任务', group: 'button', description: '创建看板任务' },
  { code: PERMISSIONS.TASK_UPDATE, label: '编辑任务', group: 'button', description: '修改任务信息' },
  { code: PERMISSIONS.TASK_MOVE, label: '流转任务', group: 'button', description: '变更任务状态' },
  { code: PERMISSIONS.APPROVAL_CREATE, label: '发起审批', group: 'button', description: '创建审批单据' },
  { code: PERMISSIONS.APPROVAL_DECIDE, label: '审批操作', group: 'button', description: '同意或驳回审批' },
  { code: PERMISSIONS.REPORT_EXPORT, label: '导出报表', group: 'button', description: '导出报表数据' },
  { code: PERMISSIONS.HOST_CONFIGURE, label: '主机配置', group: 'button', description: '切换客户端或主机模式' },
  { code: PERMISSIONS.BACKUP_RUN, label: '立即备份', group: 'button', description: '执行数据库备份' },
  { code: PERMISSIONS.BACKUP_RESTORE, label: '恢复备份', group: 'button', description: '从备份恢复数据库' },
  { code: PERMISSIONS.REMOTE_TOGGLE, label: '远程访问开关', group: 'button', description: '开启或关闭远程访问' },
  { code: PERMISSIONS.USER_MANAGE, label: '用户管理', group: 'button', description: '创建与维护系统用户' },
  { code: PERMISSIONS.DEPARTMENT_MANAGE, label: '部门管理', group: 'button', description: '维护部门树与用户归属' },
  { code: PERMISSIONS.ROLE_MANAGE, label: '角色管理', group: 'button', description: '配置角色权限' },
  { code: PERMISSIONS.MENU_MANAGE, label: '菜单权限配置', group: 'button', description: '配置角色菜单权限' },
  { code: PERMISSIONS.BUTTON_MANAGE, label: '按钮权限配置', group: 'button', description: '配置角色按钮权限' },
  { code: PERMISSIONS.OA_FORM_MANAGE, label: 'OA 表单设计', group: 'button', description: '创建与维护 OA 动态表单' },
  { code: PERMISSIONS.OA_SUBMIT, label: 'OA 提交申请', group: 'button', description: '填写并提交 OA 动态表单' },
  { code: PERMISSIONS.OA_APPROVE, label: 'OA 审批处理', group: 'api', description: '同意或驳回 OA 申请' },
  { code: PERMISSIONS.AUDIT_VIEW, label: '审计日志', group: 'api', description: '查看系统审计记录' }
];

export function isSuperAdmin(role: Role): boolean {
  return role === 'super_admin';
}

/** 拥有全部权限的角色：超级管理员与系统管理员，权限配置不能将其降权 */
export function hasFullPermissions(role: Role): boolean {
  return role === 'super_admin' || role === 'admin';
}

/** 数据权限范围：按用户所属部门划分可见数据 */
export const DATA_SCOPES = ['SELF', 'CURRENT_DEPT', 'DEPT_AND_BELOW', 'ALL'] as const;
export type DataScope = (typeof DATA_SCOPES)[number];

export const DATA_SCOPE_LABELS: Record<DataScope, string> = {
  SELF: '个人',
  CURRENT_DEPT: '当前部门',
  DEPT_AND_BELOW: '部门及以下',
  ALL: '全部部门'
};

/** 各角色的默认数据范围（角色未单独配置时生效） */
export const DEFAULT_ROLE_DATA_SCOPES: Record<BuiltInRole, DataScope> = {
  super_admin: 'ALL',
  admin: 'ALL',
  manager: 'DEPT_AND_BELOW',
  member: 'SELF',
  viewer: 'SELF'
};

/** 用户级数据范围优先于角色配置；管理员与超级管理员始终为全部部门 */
export function resolveDataScope(
  role: Role,
  userDataScope?: DataScope | null,
  roleDataScope?: DataScope | null
): DataScope {
  if (hasFullPermissions(role)) return 'ALL';
  return userDataScope ?? roleDataScope ?? DEFAULT_ROLE_DATA_SCOPES[role as BuiltInRole] ?? 'SELF';
}

export function resolvePermissions(role: Role, stored?: readonly string[] | null): readonly Permission[] {
  if (hasFullPermissions(role)) return Object.values(PERMISSIONS);
  if (stored?.length) {
    const valid = new Set<string>(Object.values(PERMISSIONS));
    return stored.filter((item): item is Permission => valid.has(item));
  }
  return ROLE_PERMISSIONS[role as BuiltInRole] ?? [];
}

export function hasPermission(
  role: Role,
  permission: Permission,
  stored?: readonly string[] | null
): boolean {
  return resolvePermissions(role, stored).includes(permission);
}
