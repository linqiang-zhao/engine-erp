export const ROLES = ['super_admin', 'admin', 'manager', 'member', 'viewer'] as const;
export type Role = (typeof ROLES)[number];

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
  SETTINGS_VIEW: 'settings:view',
  ROLE_MANAGE: 'role:manage',
  MENU_MANAGE: 'menu:manage',
  BUTTON_MANAGE: 'button:manage'
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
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
    PERMISSIONS.SETTINGS_VIEW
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
    PERMISSIONS.SETTINGS_VIEW
  ],
  viewer: [
    PERMISSIONS.PROJECT_VIEW,
    PERMISSIONS.BOARD_VIEW,
    PERMISSIONS.APPROVAL_VIEW,
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.SETTINGS_VIEW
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
  { code: PERMISSIONS.SETTINGS_VIEW, label: '设置中心', group: 'menu', description: '访问个人与系统设置' },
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
  { code: PERMISSIONS.ROLE_MANAGE, label: '角色管理', group: 'button', description: '配置角色权限' },
  { code: PERMISSIONS.MENU_MANAGE, label: '菜单权限配置', group: 'button', description: '配置角色菜单权限' },
  { code: PERMISSIONS.BUTTON_MANAGE, label: '按钮权限配置', group: 'button', description: '配置角色按钮权限' },
  { code: PERMISSIONS.AUDIT_VIEW, label: '审计日志', group: 'api', description: '查看系统审计记录' }
];

export function isSuperAdmin(role: Role): boolean {
  return role === 'super_admin';
}

export function resolvePermissions(role: Role, stored?: readonly string[] | null): readonly Permission[] {
  if (isSuperAdmin(role)) return Object.values(PERMISSIONS);
  if (stored?.length) {
    const valid = new Set<string>(Object.values(PERMISSIONS));
    return stored.filter((item): item is Permission => valid.has(item));
  }
  return ROLE_PERMISSIONS[role];
}

export function hasPermission(
  role: Role,
  permission: Permission,
  stored?: readonly string[] | null
): boolean {
  return resolvePermissions(role, stored).includes(permission);
}
