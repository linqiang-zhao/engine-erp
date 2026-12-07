import { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  FileBarChart,
  LayoutDashboard,
  Server,
  Settings2,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { AppShell, type NavItem } from '@erp/ui';
import { clearSession } from '../api/client';
import { useAuth } from '../auth/useAuth';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { BoardPage } from './pages/BoardPage';
import { HostConsolePage } from './pages/HostConsolePage';
import { LoginPage } from './pages/LoginPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

type RbacNavItem = NavItem & { permission?: string };

const allNavItems: RbacNavItem[] = [
  { key: 'board', label: '项目看板', icon: <LayoutDashboard size={18} />, permission: 'board:view' },
  { key: 'approvals', label: '审批中心', icon: <ClipboardCheck size={18} />, badge: 3, permission: 'approval:view' },
  { key: 'reports', label: '报表中心', icon: <FileBarChart size={18} />, permission: 'report:view' },
  { key: 'host', label: '主机控制台', icon: <Server size={18} />, permission: 'host:view' },
  { key: 'settings', label: '设置中心', icon: <Settings2 size={18} />, permission: 'settings:view' }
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
  const { user, can, loading, logout, switchUser } = useAuth();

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
    return <LoginPage onSuccess={() => setAuthenticated(true)} />;
  }

  const navItems =
    loading || user?.role === 'super_admin'
      ? allNavItems
      : allNavItems.filter((item) => !item.permission || can(item.permission));
  const activeKey = navItems.some((item) => item.key === active) ? active : (navItems[0]?.key ?? 'board');

  const page = {
    board: <BoardPage />,
    approvals: <ApprovalsPage />,
    reports: <ReportsPage />,
    host: <HostConsolePage />,
    settings: <SettingsPage />
  }[activeKey] ?? <BoardPage />;

  return (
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
  );
}
