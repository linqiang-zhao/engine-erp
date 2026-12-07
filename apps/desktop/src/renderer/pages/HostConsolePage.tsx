import { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cloud,
  Database,
  HardDrive,
  Play,
  RotateCcw,
  Server,
  ShieldAlert
} from 'lucide-react';
import { StatusBadge } from '@erp/ui';
import type { ModeSwitchRequest } from '@erp/shared';
import { useAuth } from '../../auth/useAuth';

const STEPS = ['停止服务', '全量备份', '数据迁移校验', '切换模式', '创建回滚点'];

export function HostConsolePage() {
  const { can } = useAuth();
  const [mode, setMode] = useState<'client' | 'host'>('client');
  const [server, setServer] = useState<'running' | 'stopped'>('stopped');
  const [health, setHealth] = useState<{ status: string; database: boolean; diskFreeMb: number } | null>(null);
  const [wizardStep, setWizardStep] = useState(-1);
  const [backups, setBackups] = useState<Array<{ fileName: string; sizeBytes: number; createdAt: string }>>([]);
  const [tunnelEnabled, setTunnelEnabled] = useState(false);
  const [message, setMessage] = useState('');

  const token = localStorage.getItem('erp.accessToken') ?? '';

  useEffect(() => {
    window.electronAPI
      .hostStatus()
      .then((status) => setServer(status.server))
      .catch((error: Error) => console.error('读取主机状态失败', error));

    if (token) {
      window.electronAPI
        .listBackups(token)
        .then(setBackups)
        .catch((error: Error) => console.error('读取备份失败', error));
      window.electronAPI
        .getTunnelConfig(token)
        .then((config) => setTunnelEnabled(config.enabled))
        .catch((error: Error) => console.error('读取隧道配置失败', error));
    }
  }, [token]);

  const switchMode = (target: 'client' | 'host') => {
    if (target === mode) return;
    setWizardStep(0);
    const request: ModeSwitchRequest = {
      targetMode: target,
      confirmBackup: true,
      rollbackPoint: `rollback-${Date.now()}`
    };
    STEPS.forEach((_, index) => {
      window.setTimeout(() => setWizardStep(index + 1), (index + 1) * 420);
    });
    window.electronAPI
      .switchMode(request)
      .then((result) => {
        setMode(result.mode);
        setMessage(`已切换至${result.mode === 'host' ? '主机' : '客户端'}模式，回滚点已创建`);
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const checkHealth = () => {
    window.electronAPI
      .checkHealth()
      .then((result) => setHealth(result))
      .catch((error: Error) => setMessage(error.message));
  };

  const runBackup = () => {
    if (!token) return;
    window.electronAPI
      .runBackup(token)
      .then((result) => {
        setMessage(`备份完成：${result.fileName}`);
        return window.electronAPI.listBackups(token);
      })
      .then(setBackups)
      .catch((error: Error) => setMessage(error.message));
  };

  const toggleRemote = () => {
    if (!token) return;
    window.electronAPI
      .toggleTunnel(token, !tunnelEnabled)
      .then((result) => {
        setTunnelEnabled(result.enabled);
        setMessage(result.enabled ? '远程访问已开启' : '远程访问已关闭');
      })
      .catch((error: Error) => setMessage(error.message));
  };

  const cards = [
    { label: '当前模式', value: mode === 'host' ? '主机模式' : '客户端模式', icon: Server, tone: 'from-blue-600 to-sky-500' },
    { label: 'API 服务', value: server === 'running' ? '运行中' : '已停止', icon: Activity, tone: 'from-emerald-500 to-teal-500' },
    { label: '数据库', value: health?.database ? '已连接' : '待检查', icon: Database, tone: 'from-indigo-500 to-violet-500' },
    { label: '磁盘空间', value: health ? `${health.diskFreeMb} MB` : '待检查', icon: HardDrive, tone: 'from-amber-500 to-orange-500' }
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">主机控制台</h1>
            <p className="mt-1 text-sm text-slate-500">管理本机服务、数据库、备份与远程访问</p>
          </div>
          {can('host:configure') ? (
            <div className="flex gap-2">
              <button type="button" onClick={() => switchMode('client')} className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition ${mode === 'client' ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                客户端模式
              </button>
              <button type="button" onClick={() => switchMode('host')} className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition ${mode === 'host' ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                主机模式
              </button>
            </div>
          ) : (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500">只读模式</span>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card">
            <div className="flex items-center justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${item.tone} text-white`}>
                <item.icon size={18} />
              </span>
              <StatusBadge label={item.value} tone={item.value === '运行中' || item.value === '已连接' ? 'success' : 'neutral'} />
            </div>
            <p className="mt-4 text-xs text-slate-500">{item.label}</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{item.value}</p>
          </div>
        ))}
      </section>

      {wizardStep >= 0 ? (
        <section className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-sky-50 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-blue-900">模式切换向导</h2>
            <span className="text-xs text-blue-600">禁止跳步 · 自动创建回滚点</span>
          </div>
          <div className="mt-5 grid grid-cols-5 gap-3">
            {STEPS.map((step, index) => (
              <div key={step} className="flex flex-col items-center gap-2">
                <div className={`grid h-9 w-9 place-items-center rounded-full text-xs font-bold ${index < wizardStep ? 'bg-blue-600 text-white' : index === wizardStep ? 'bg-sky-400 text-white animate-pulse' : 'bg-white text-slate-400'}`}>
                  {index < wizardStep ? <CheckCircle2 size={17} /> : index + 1}
                </div>
                <span className={`text-center text-xs ${index <= wizardStep ? 'font-medium text-blue-800' : 'text-slate-400'}`}>{step}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">备份与恢复</h2>
            {can('backup:run') ? (
              <button type="button" onClick={runBackup} className="flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">
                <Play size={14} /> 立即备份
              </button>
            ) : null}
          </div>
          <div className="mt-4 space-y-3">
            {backups.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-400">暂无备份记录</div>
            ) : (
              backups.slice(0, 5).map((item) => (
                <div key={item.fileName} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                  <HardDrive size={17} className="text-blue-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">{item.fileName}</p>
                    <p className="text-xs text-slate-400">{(item.sizeBytes / 1024 / 1024).toFixed(2)} MB · {new Date(item.createdAt).toLocaleString()}</p>
                  </div>
                  <button type="button" className="cursor-pointer text-xs text-blue-600 hover:underline"><RotateCcw size={13} className="inline" /> 恢复</button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">健康检查与远程访问</h2>
            <button type="button" onClick={checkHealth} className="cursor-pointer text-xs text-blue-600 hover:underline">重新检查</button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { label: '服务状态', value: server === 'running' ? '正常' : '停止' },
              { label: '数据库连接', value: health?.database ? '正常' : '未检查' },
              { label: '磁盘空间', value: health ? `${health.diskFreeMb} MB` : '未检查' },
              { label: '健康评分', value: health?.status === 'healthy' ? '优秀' : '待优化' }
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-slate-50 p-3 text-sm">
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className="mt-1 font-semibold text-slate-800">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
              <ShieldAlert size={16} />
              远程访问安全检查
            </div>
            <p className="mt-2 text-xs leading-5 text-amber-700/80">
              仅映射 HTTPS API 网关；管理员 MFA、JWT、RBAC、限流、审计和 CORS 必须全部通过。
            </p>
            {can('remote:toggle') ? (
              <button
                type="button"
                onClick={toggleRemote}
                className={`mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${tunnelEnabled ? 'bg-rose-500 text-white' : 'bg-slate-900 text-white'}`}
              >
                <Cloud size={15} />
                {tunnelEnabled ? '关闭远程访问' : '开启远程访问'}
              </button>
            ) : (
              <p className="mt-4 rounded-xl bg-white/70 p-3 text-xs text-amber-700">当前角色无权切换远程访问。</p>
            )}
          </div>
          {message ? <p className="mt-3 text-xs text-blue-600">{message}</p> : null}
        </section>
      </div>
    </div>
  );
}
