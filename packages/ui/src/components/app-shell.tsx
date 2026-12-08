import React, { useEffect, useState } from 'react';
import {
  Bell,
  ChevronDown,
  CircleHelp,
  Grid2X2,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck
} from 'lucide-react';
import clsx from 'clsx';

export interface NavItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  children?: NavItem[];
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
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('erp.sidebarCollapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('erp.sidebarCollapsed', String(collapsed));
    } catch {
      // 忽略无 localStorage 环境下的持久化失败
    }
  }, [collapsed]);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const hasActiveChild = (item: NavItem) => item.children?.some((child) => child.key === activeKey) ?? false;
  const isGroupOpen = (item: NavItem) => openGroups[item.key] ?? hasActiveChild(item);

  const handleGroupClick = (item: NavItem) => {
    if (!item.children?.length) {
      onNavigate(item.key);
      return;
    }
    const nextOpen = !isGroupOpen(item);
    const nextGroups: Record<string, boolean> = {};
    Object.keys(openGroups).forEach((key) => { nextGroups[key] = false; });
    nextGroups[item.key] = nextOpen;

    if (collapsed) {
      setCollapsed(false);
    }
    setOpenGroups(nextGroups);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900">
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl">
        <div
          className={clsx(
            'flex shrink-0 items-center transition-[width] duration-300 ease-in-out',
            collapsed ? 'w-64 justify-start md:w-[76px] md:justify-center' : 'w-64'
          )}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-gradient-to-br from-blue-600 to-sky-400 text-white shadow-lg shadow-blue-500/25 ring-1 ring-white/30">
            <LayoutDashboard size={19} strokeWidth={2.2} />
          </span>
          <span
            className={clsx(
              'ml-3 whitespace-nowrap text-base font-bold tracking-tight text-slate-900',
              collapsed ? 'md:hidden' : ''
            )}
          >
            {brand}
          </span>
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
              aria-label="用户菜单"
              onClick={() => setUserMenuOpen((open) => !open)}
              className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-sm transition hover:bg-slate-100"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-xs font-bold text-white shadow-sm">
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

      <aside
        className={clsx(
          'fixed bottom-0 left-0 top-16 z-30 hidden border-r border-slate-200/80 bg-white/95 px-3 py-4 backdrop-blur-xl transition-[width] duration-300 ease-in-out md:block',
          collapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        <div className={clsx('border-b border-slate-100', collapsed ? 'pb-4' : 'px-1 pb-4')}>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? '展开菜单' : '收起菜单'}
            aria-expanded={!collapsed}
            title={collapsed ? '展开菜单' : '收起菜单'}
            className={clsx(
              'group flex cursor-pointer items-center rounded-xl border border-slate-200/90 bg-white text-slate-500 shadow-sm transition-all duration-200 hover:border-blue-200 hover:bg-blue-50/70 hover:text-blue-600 hover:shadow-md',
              collapsed ? 'mx-auto h-10 w-10 justify-center' : 'h-10 w-full justify-between px-3'
            )}
          >
            <span className="flex items-center gap-2 text-xs font-semibold">
              {collapsed ? (
                <PanelLeftOpen size={18} strokeWidth={2.1} />
              ) : (
                <>
                  <PanelLeftClose size={17} strokeWidth={2.1} />
                  <span>收起菜单</span>
                </>
              )}
            </span>
            {collapsed ? null : (
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                ⌘ /
              </span>
            )}
          </button>
        </div>

        <p
          className={clsx(
            'mb-2 mt-5 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400',
            collapsed ? 'sr-only' : ''
          )}
        >
          工作台
        </p>

        <nav className="flex flex-col gap-1.5">
          {navItems.map((item) => {
            const active = activeKey === item.key;
            const children = item.children ?? [];
            const hasChildren = children.length > 0;
            const childActive = hasActiveChild(item);
            const groupOpen = isGroupOpen(item);
            return (
              <div key={item.key} className="group relative">
                <button
                  type="button"
                  onClick={() => handleGroupClick(item)}
                  aria-label={collapsed ? item.label : undefined}
                  aria-expanded={hasChildren ? groupOpen : undefined}
                  title={collapsed && !hasChildren ? item.label : undefined}
                  className={clsx(
                    'relative flex h-12 w-full cursor-pointer items-center rounded-xl text-sm font-medium transition-all duration-200',
                    collapsed ? 'justify-center px-0' : 'gap-3 px-3',
                    active || childActive
                      ? 'bg-gradient-to-br from-blue-600 via-blue-600 to-blue-500 text-white shadow-lg shadow-blue-600/25 ring-1 ring-white/20'
                      : 'text-slate-600 hover:bg-slate-100/90 hover:text-blue-600 hover:shadow-sm'
                  )}
                >
                  <span
                    className={clsx(
                      'grid shrink-0 place-items-center rounded-lg transition-all duration-200',
                      collapsed ? 'h-8 w-8' : 'h-7 w-7',
                      active || childActive ? 'bg-white/[0.12]' : 'bg-transparent group-hover:bg-white/80'
                    )}
                  >
                    {item.icon}
                  </span>
                  <span className={clsx('truncate text-left', collapsed ? 'sr-only' : 'flex-1')}>
                    {item.label}
                  </span>
                  {item.badge ? (
                    collapsed ? (
                      <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500" aria-hidden="true" />
                    ) : (
                      <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                        {item.badge}
                      </span>
                    )
                  ) : null}
                  {hasChildren && !collapsed ? (
                    <ChevronDown
                      size={14}
                      className={clsx('ml-auto shrink-0 transition-transform duration-200', groupOpen ? 'rotate-180' : '')}
                    />
                  ) : null}
                  {collapsed && !hasChildren ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 scale-95 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-all duration-150 group-hover:scale-100 group-hover:opacity-100"
                    >
                      {item.label}
                      <span className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-slate-900" />
                    </span>
                  ) : null}
                </button>

                {hasChildren && !collapsed ? (
                  <div
                    aria-hidden={!groupOpen}
                    className={clsx(
                      'grid transition-all duration-300 ease-in-out',
                      groupOpen ? 'mt-1 grid-rows-[1fr] opacity-100' : 'mt-0 grid-rows-[0fr] opacity-0'
                    )}
                  >
                    <div className="ml-5 min-h-0 overflow-hidden border-l border-slate-200/80 pl-2">
                      <div className="space-y-1 pb-1">
                        {children.map((child) => {
                          const childIsActive = activeKey === child.key;
                          return (
                            <button
                              key={child.key}
                              type="button"
                              tabIndex={groupOpen ? 0 : -1}
                              onClick={() => onNavigate(child.key)}
                              className={clsx(
                                'flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-xs font-medium transition',
                                childIsActive
                                  ? 'bg-blue-50 text-blue-600 shadow-sm'
                                  : 'text-slate-500 hover:bg-slate-100 hover:text-blue-600'
                              )}
                            >
                              <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', childIsActive ? 'bg-blue-600' : 'bg-slate-300')} />
                              <span className="truncate">{child.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : null}

                {hasChildren && collapsed ? (
                  <div className="pointer-events-none invisible absolute left-full top-0 z-50 ml-3 w-48 rounded-xl border border-slate-200/80 bg-white p-2 opacity-0 shadow-2xl transition-all duration-150 group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100">
                    <p className="px-2 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      {item.label}
                    </p>
                    {children.map((child) => (
                      <button
                        key={child.key}
                        type="button"
                        onClick={() => onNavigate(child.key)}
                        className={clsx(
                          'flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-xs font-medium transition',
                          activeKey === child.key
                            ? 'bg-blue-50 text-blue-600'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600'
                        )}
                      >
                        <span className="grid h-5 w-5 shrink-0 place-items-center text-slate-400">{child.icon}</span>
                        <span className="truncate">{child.label}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="absolute inset-x-3 bottom-5">
          <div
            className={clsx(
              'group relative rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:border-blue-200 hover:shadow-md',
              collapsed ? 'mx-auto w-12 p-1' : 'p-3'
            )}
          >
            <div className={clsx('flex items-center', collapsed ? 'justify-center' : 'gap-3')}>
              <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 text-xs font-bold text-white shadow-md">
                项
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
              </span>
              {collapsed ? null : (
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">项目管理系统</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    服务器已连接
                  </p>
                </div>
              )}
            </div>
            {collapsed ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 scale-95 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-all duration-150 group-hover:scale-100 group-hover:opacity-100"
              >
                项目管理系统 · 服务器已连接
                <span className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-slate-900" />
              </span>
            ) : null}
          </div>
        </div>
      </aside>

      <main
        className={clsx(
          'pt-16 transition-[padding] duration-300 ease-in-out',
          collapsed ? 'md:pl-[76px]' : 'md:pl-64',
          rightRail ? '2xl:pr-80' : ''
        )}
      >
        <div className="mx-auto max-w-[1600px] p-4 sm:p-6">{children}</div>
      </main>

      {rightRail ? (
        <aside className="fixed bottom-0 right-0 top-16 z-20 hidden w-80 overflow-y-auto border-l border-slate-200/80 bg-white/95 p-5 backdrop-blur 2xl:block">
          {rightRail}
        </aside>
      ) : null}
    </div>
  );
}
