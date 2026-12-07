import React, { useState } from 'react';
import {
  Bell,
  ChevronDown,
  CircleHelp,
  Grid2X2,
  LayoutDashboard,
  Search,
  ShieldCheck
} from 'lucide-react';
import clsx from 'clsx';

export interface NavItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export interface AppShellProps {
  brand: string;
  modeLabel: string;
  userLabel: string;
  navItems: NavItem[];
  activeKey: string;
  onNavigate: (key: string) => void;
  children: React.ReactNode;
  rightRail?: React.ReactNode;
  onSwitchUser?: () => void;
  onLogout?: () => void;
}

export function AppShell({
  brand,
  modeLabel,
  userLabel,
  navItems,
  activeKey,
  onNavigate,
  children,
  rightRail,
  onSwitchUser,
  onLogout
}: AppShellProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900">
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl">
        <div className="flex w-64 items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-lg shadow-blue-500/25">
            <LayoutDashboard size={18} />
          </span>
          <span className="text-base font-bold tracking-tight text-slate-900">{brand}</span>
        </div>

        <div className="mx-auto hidden max-w-md flex-1 md:block">
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="search"
              aria-label="全局搜索"
              className="h-10 w-full rounded-xl border border-transparent bg-slate-100 pl-9 pr-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              placeholder="搜索项目、任务、审批单"
            />
          </label>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 lg:inline-flex">
            <ShieldCheck size={14} />
            {modeLabel}
          </span>
          {[Bell, CircleHelp, Grid2X2].map((Icon, index) => (
            <button
              key={index}
              type="button"
              aria-label="工具栏操作"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-blue-600 active:scale-95"
            >
              <Icon size={17} />
            </button>
          ))}
          <div className="relative ml-1">
            <button
              type="button"
              onClick={() => setUserMenuOpen((open) => !open)}
              className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-sm transition hover:bg-slate-100"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-xs font-bold text-white">
                {userLabel.slice(0, 1)}
              </span>
              <span className="hidden font-medium sm:inline">{userLabel}</span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>
            {userMenuOpen ? (
              <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); onSwitchUser?.(); }}
                  className="w-full cursor-pointer px-4 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                >
                  切换用户
                </button>
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); onLogout?.(); }}
                  className="w-full cursor-pointer px-4 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
                >
                  退出登录
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-16 z-30 hidden w-64 border-r border-slate-200/80 bg-white/95 px-3 py-5 backdrop-blur md:block">
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.key)}
              className={clsx(
                'flex h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium transition',
                activeKey === item.key
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-500/25'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600'
              )}
            >
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge ? (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="absolute inset-x-3 bottom-5 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-sky-50 p-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 text-xs font-bold text-white">
              项
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-800">项目管理系统</p>
              <p className="text-xs text-slate-500">服务器已连接</p>
            </div>
          </div>
        </div>
      </aside>

      <main className={clsx('pt-16 md:pl-64', rightRail ? 'xl:pr-80' : '')}>
        <div className="mx-auto max-w-[1600px] p-4 sm:p-6">{children}</div>
      </main>

      {rightRail ? (
        <aside className="fixed bottom-0 right-0 top-16 z-20 hidden w-80 overflow-y-auto border-l border-slate-200/80 bg-white/95 p-5 backdrop-blur xl:block">
          {rightRail}
        </aside>
      ) : null}
    </div>
  );
}
