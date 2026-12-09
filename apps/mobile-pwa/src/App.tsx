import { useEffect, useState } from 'react';
import { hasFullPermissions, subscribeToast, type ToastEvent } from '@erp/shared';
import { Bell, ChevronDown, Search } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { clearSession } from './api/client';
import { useAuth } from './auth/useAuth';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { BoardPage } from './pages/BoardPage';
import { LoginPage } from './pages/LoginPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

function ToastHost() {
  const [toast, setToast] = useState<ToastEvent | null>(null);

  useEffect(() => subscribeToast(setToast), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  const tones: Record<ToastEvent['kind'], string> = {
    success: 'bg-emerald-600',
    error: 'bg-rose-600',
    info: 'bg-slate-900'
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex justify-center px-4">
      <div className={`pointer-events-auto max-w-sm rounded-xl px-4 py-2.5 text-sm text-white shadow-lg ${tones[toast.kind]}`}>
        {toast.message}
      </div>
    </div>
  );
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(() => Boolean(localStorage.getItem('erp.accessToken')));
  const [active, setActive] = useState('board');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { can, user, loading, logout, switchUser, reload } = useAuth();

  useEffect(() => {
    const handler = () => {
      clearSession();
      setAuthenticated(false);
      setActive('board');
      setUserMenuOpen(false);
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

  const allKeys = ['board', 'approvals', 'reports', 'settings'];
  const visibleKeys =
    loading || hasFullPermissions(user?.role ?? 'viewer')
      ? allKeys
      : [
          can('board:view') ? 'board' : null,
          can('approval:view') ? 'approvals' : null,
          can('report:view') ? 'reports' : null,
          can('settings:view') ? 'settings' : null
        ].filter((key): key is string => Boolean(key));
  const activeKey = visibleKeys.includes(active) ? active : (visibleKeys[0] ?? '');

  const page = {
    board: <BoardPage />,
    approvals: <ApprovalsPage />,
    reports: <ReportsPage />,
    settings: <SettingsPage />
  }[activeKey] ?? <BoardPage />;

  return (
    <div className="min-h-screen bg-[#F6F8FC] pb-16">
      <ToastHost />
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl">
        <button type="button" className="flex cursor-pointer items-center gap-1 text-sm font-semibold text-slate-800">
          智慧园区项目 <ChevronDown size={14} className="text-slate-400" />
        </button>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" aria-label="搜索" className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-slate-100">
            <Search size={18} />
          </button>
          <button type="button" aria-label="通知" className="relative grid h-9 w-9 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-slate-100">
            <Bell size={18} />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500" />
          </button>
          <div className="relative">
            <button
              type="button"
              aria-label="用户菜单"
              onClick={() => setUserMenuOpen((open) => !open)}
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 text-xs font-bold text-white"
            >
              {(user?.displayName ?? '用').slice(0, 1)}
            </button>
            {userMenuOpen ? (
              <div className="absolute right-0 top-full z-50 mt-2 w-36 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); switchUser(); }}
                  className="w-full cursor-pointer px-3 py-2 text-left text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                >
                  切换用户
                </button>
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); logout(); }}
                  className="w-full cursor-pointer px-3 py-2 text-left text-xs text-rose-600 hover:bg-rose-50"
                >
                  退出登录
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="pt-14">{page}</main>
      <BottomNav active={activeKey} onChange={setActive} visibleKeys={visibleKeys} />
    </div>
  );
}
