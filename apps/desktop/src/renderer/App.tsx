import { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  FileBarChart,
  KeyRound,
  LayoutDashboard,
  Network,
  Server,
  FilePlus2,
  FileStack,
  FileText,
  Inbox,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users
} from 'lucide-react';
import { Alert, Snackbar } from '@mui/material';
import { hasFullPermissions, subscribeToast, type ToastEvent } from '@erp/shared';
import { AppShell, type NavItem } from '@erp/ui';
import { clearSession } from '../api/client';
import { useAuth } from '../auth/useAuth';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { BoardPage } from './pages/BoardPage';
import { HostConsolePage } from './pages/HostConsolePage';
import { LoginPage } from './pages/LoginPage';
import { OaPage, type OaTab } from './pages/OaPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage, type SettingsTab } from './pages/SettingsPage';

function ToastHost() {
  const [toast, setToast] = useState<ToastEvent | null>(null);

  useEffect(() => subscribeToast(setToast), []);

  return (
    <Snackbar
      open={Boolean(toast)}
      autoHideDuration={3200}
      onClose={() => setToast(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert severity={toast?.kind ?? 'info'} variant="filled" onClose={() => setToast(null)}>
        {toast?.message ?? ''}
      </Alert>
    </Snackbar>
  );
}

type RbacNavItem = NavItem & { permission?: string };

const SETTINGS_CHILDREN: NavItem[] = [
  { key: 'settings/users', label: '用户管理', icon: <Users size={16} /> },
  { key: 'settings/departments', label: '部门管理', icon: <Network size={16} /> },
  { key: 'settings/roles', label: '角色权限', icon: <ShieldCheck size={16} /> },
  { key: 'settings/menus', label: '菜单权限', icon: <ClipboardCheck size={16} /> },
  { key: 'settings/buttons', label: '按钮权限', icon: <Settings2 size={16} /> },
  { key: 'settings/security', label: '个人安全', icon: <KeyRound size={16} /> }
];

const SETTINGS_TAB_BY_KEY: Record<string, SettingsTab> = {  'settings/users': '用户管理',
  'settings/departments': '部门管理',
  'settings/roles': '角色权限',
  'settings/menus': '菜单权限',
  'settings/buttons': '按钮权限',
  'settings/security': '个人安全'
};

const OA_CHILDREN: NavItem[] = [
  { key: 'oa/my', label: '我的申请', icon: <FilePlus2 size={16} /> },
  { key: 'oa/approvals', label: 'OA 审批', icon: <Inbox size={16} /> },
  { key: 'oa/forms', label: '表单管理', icon: <FileText size={16} /> }
];

const OA_TAB_BY_KEY: Record<string, OaTab> = {
  'oa/my': '我的申请',
  'oa/approvals': 'OA审批',
  'oa/forms': '表单管理'
};

const allNavItems: RbacNavItem[] = [
  { key: 'board', label: '项目看板', icon: <LayoutDashboard size={18} />, permission: 'board:view' },
  { key: 'approvals', label: '审批中心', icon: <ClipboardCheck size={18} />, badge: 3, permission: 'approval:view' },
  { key: 'reports', label: '报表中心', icon: <FileBarChart size={18} />, permission: 'report:view' },
  { key: 'host', label: '主机控制台', icon: <Server size={18} />, permission: 'host:view' },
  { key: 'oa', label: 'OA 办公', icon: <FileStack size={18} />, permission: 'oa:view', children: OA_CHILDREN },
  { key: 'settings', label: '用户中心', icon: <Settings2 size={18} />, permission: 'settings:view', children: SETTINGS_CHILDREN }
];

function RightRail() {
  const todos = [
    { label: '施工图会审确认', project: '智慧园区建设项目', count: 6, tone: 'text-blue-600' },
    { label: '第三季度采购审批', project: '物资采购专项', count: 3, tone: 'text-amber-600' },
    { label: '现场安全巡检复核', project: '一期土建工程', count: 2, tone: 'text-emerald-600' }
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">待办事项</h3>
          <button className="cursor-pointer text-xs font-medium text-blue-600 hover:underline">更多</button>
        </div>
        <div className="mt-3 space-y-3">
          {todos.map((item) => (
            <div key={item.label} className="flex items-start gap-3 rounded-xl p-2 transition hover:bg-slate-50">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.tone.replace('text-', 'bg-')}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">{item.label}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">{item.project}</p>
              </div>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card">
        <h3 className="text-sm font-semibold text-slate-900">项目概况</h3>
        <div className="mt-4 space-y-4">
          {[
            { label: '在建项目', value: 12, trend: '+8.2%', color: 'from-blue-500 to-cyan-400' },
            { label: '本月验收', value: 5, trend: '+12.5%', color: 'from-emerald-500 to-teal-400' },
            { label: '风险预警', value: 2, trend: '-1.4%', color: 'from-amber-500 to-orange-400' }
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-3">
              <span className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${item.color} text-white`}>
                <Sparkles size={16} />
              </span>
              <div className="flex-1">
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className="text-lg font-bold text-slate-900">{item.value}</p>
              </div>
              <span className="text-xs font-semibold text-emerald-600">{item.trend}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-sky-50 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-blue-800">
          <ShieldCheck size={16} />
          服务器唯一事实源
        </div>
        <p className="mt-2 text-xs leading-5 text-blue-700/80">
          所有业务数据通过 HTTPS API 写入服务器数据库，本地仅保留只读缓存。
        </p>
      </section>
    </div>
  );
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(() => Boolean(localStorage.getItem('erp.accessToken')));
  const [active, setActive] = useState('board');
  const { user, can, loading, logout, switchUser, reload } = useAuth();

  useEffect(() => {
    const handler = () => {
      clearSession();
      setAuthenticated(false);
      setActive('board');
    };
    window.addEventListener('erp:unauthorized', handler);
    window.addEventListener('erp:switch-user', handler);
    return () => {
      window.removeEventListener('erp:unauthorized', handler);
      window.removeEventListener('erp:switch-user', handler);
    };
  }, []);

  if (!authenticated) {
    return (
      <>
        <ToastHost />
        <LoginPage onSuccess={() => { void reload(); setAuthenticated(true); }} />
      </>
    );
  }

  const navItems =
    loading || hasFullPermissions(user?.role ?? 'viewer')
      ? allNavItems
      : allNavItems.filter((item) => !item.permission || can(item.permission));
  const activeKey = navItems.some((item) => item.key === active || item.children?.some((child) => child.key === active))
    ? active
    : (navItems[0]?.key ?? 'board');

  const page = {
    board: <BoardPage />,
    approvals: <ApprovalsPage />,
    reports: <ReportsPage />,
    host: <HostConsolePage />,
    oa: <OaPage />,
    'oa/my': <OaPage tab="我的申请" />,
    'oa/approvals': <OaPage tab="OA审批" />,
    'oa/forms': <OaPage tab="表单管理" />,
    settings: <SettingsPage />,
    'settings/users': <SettingsPage tab="用户管理" />,
    'settings/departments': <SettingsPage tab="部门管理" />,
    'settings/roles': <SettingsPage tab="角色权限" />,
    'settings/menus': <SettingsPage tab="菜单权限" />,
    'settings/buttons': <SettingsPage tab="按钮权限" />,
    'settings/security': <SettingsPage tab="个人安全" />
  }[activeKey] ?? <BoardPage />;

  return (
    <>
      <ToastHost />
      <AppShell
      brand="工程项目管理系统"
      modeLabel="客户端模式"
      userLabel={user?.displayName ?? '当前用户'}
      navItems={navItems}
      activeKey={activeKey}
      onNavigate={setActive}
      onSwitchUser={switchUser}
      onLogout={logout}
      rightRail={<RightRail />}
    >
        {page}
      </AppShell>
    </>
  );
}
