import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  FileBarChart,
  FolderKanban,
  HardDriveDownload,
  ListTodo,
  MoreHorizontal,
  ScanLine,
  Server,
  ShieldCheck,
  Users
} from 'lucide-react';
import { ChartCard, DataTable, StatusBadge, type TableColumn } from '@erp/ui';
import type { TaskDto } from '@erp/shared';
import { apiClient } from '../../api/client';
import { useAuth } from '../../auth/useAuth';

const DEMO_TASKS: TaskDto[] = [
  {
    id: 'd1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    projectId: 'c1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    title: '完成基础施工图会审',
    description: '组织设计、施工、监理三方确认基础施工图。',
    status: 'in_progress',
    priority: 'high',
    progress: 45,
    dueDate: new Date('2026-12-18'),
    version: 1,
    createdBy: 'a1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    createdAt: new Date('2026-12-01'),
    updatedAt: new Date('2026-12-02')
  },
  {
    id: 'e2f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    projectId: 'c1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    title: '提交第三季度采购审批',
    description: '汇总电缆、桥架及辅材采购计划并提交审批。',
    status: 'todo',
    priority: 'urgent',
    progress: 0,
    version: 1,
    createdBy: 'a1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    createdAt: new Date('2026-12-01'),
    updatedAt: new Date('2026-12-02')
  }
];

const TREND = [
  { date: '07月', value: 38 },
  { date: '08月', value: 52 },
  { date: '09月', value: 46 },
  { date: '10月', value: 71 },
  { date: '11月', value: 66 },
  { date: '12月', value: 92 }
];

const STATUS = [
  { name: '进行中', value: 46, color: '#2563EB' },
  { name: '待处理', value: 28, color: '#0EA5E9' },
  { name: '已完成', value: 18, color: '#10B981' },
  { name: '已阻塞', value: 8, color: '#F59E0B' }
];

const ALERTS = [
  { project: '智慧园区建设项目', item: '基础施工材料到场延迟', level: '高', owner: '李工' },
  { project: '一期土建工程', item: '消防验收资料待补充', level: '中', owner: '王敏' },
  { project: '机电安装专项', item: '设备巡检发现异常', level: '中', owner: '张伟' }
];

const KPIS = [
  { label: '项目总数', value: '128', unit: '个', trend: '+8.2%', color: 'from-blue-600 to-blue-500' },
  { label: '进行中任务', value: '356', unit: '项', trend: '+12.4%', color: 'from-sky-500 to-cyan-400' },
  { label: '待我审批', value: '36', unit: '单', trend: '-3.1%', color: 'from-indigo-500 to-violet-500' },
  { label: '延期项目', value: '2', unit: '个', trend: '-1.4%', color: 'from-amber-500 to-orange-500' }
];

const QUICK = [
  { label: '新建项目', icon: FolderKanban, permission: 'project:create' },
  { label: '任务看板', icon: ListTodo, permission: 'board:view' },
  { label: '待我审批', icon: ClipboardList, permission: 'approval:view' },
  { label: '报表查询', icon: FileBarChart, permission: 'report:view' },
  { label: '巡检记录', icon: ScanLine },
  { label: '附件管理', icon: ShieldCheck },
  { label: '备份管理', icon: HardDriveDownload, permission: 'backup:run' },
  { label: '主机状态', icon: Server, permission: 'host:view' },
  { label: '更多应用', icon: MoreHorizontal }
];

export function BoardPage() {
  const { can } = useAuth();
  const [tasks, setTasks] = useState(DEMO_TASKS);
  const [selected, setSelected] = useState<TaskDto | null>(null);

  useEffect(() => {
    apiClient
      .get<TaskDto[]>('/boards/tasks?projectId=c1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e')
      .then((rows) => {
        if (rows.length) setTasks(rows);
      })
      .catch((error: Error) => console.error('加载任务失败，使用演示数据', error));
  }, []);

  const columns: TableColumn<(typeof ALERTS)[number]>[] = [
    { key: 'project', header: '项目', render: (row) => <span className="font-medium text-slate-800">{row.project}</span> },
    { key: 'item', header: '预警事项', render: (row) => row.item },
    {
      key: 'level',
      header: '级别',
      render: (row) => <StatusBadge label={row.level} tone={row.level === '高' ? 'danger' : 'warning'} />
    },
    { key: 'owner', header: '负责人', render: (row) => row.owner }
  ];

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-white via-blue-50/80 to-sky-50 p-6 shadow-card">
        <div className="relative z-10 max-w-lg">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-600">
            <CalendarDays size={14} />
            2026年12月2日 · 星期三
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">上午好，张经理 👋</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            欢迎使用工程项目管理系统。今日有 3 项审批待处理，2 个项目需要关注进度风险。
          </p>
        </div>
        <div className="pointer-events-none absolute -right-6 top-1/2 hidden h-64 w-96 -translate-y-1/2 lg:block">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-400/25 to-cyan-300/25 blur-2xl" />
          <div className="absolute right-10 top-8 h-28 w-44 rotate-[-8deg] rounded-2xl border border-white/70 bg-white/70 shadow-xl backdrop-blur" />
          <div className="absolute right-24 top-20 h-20 w-32 rotate-[7deg] rounded-xl border border-white/70 bg-gradient-to-br from-blue-500/80 to-cyan-400/80 shadow-lg" />
          <div className="absolute right-4 bottom-8 h-16 w-24 rounded-xl bg-white/80 shadow-lg backdrop-blur" />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((item) => (
          <div key={item.label} className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-lg">
            <div className="flex items-start justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${item.color} text-white shadow-md`}>
                <ArrowUpRight size={18} />
              </span>
              <span className="text-xs font-semibold text-emerald-600">{item.trend}</span>
            </div>
            <p className="mt-4 text-xs text-slate-500">{item.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {item.value}<span className="ml-1 text-sm font-medium text-slate-400">{item.unit}</span>
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">快捷入口</h2>
          <span className="text-xs text-slate-400">常用功能一键直达</span>
        </div>
        <div className="grid grid-cols-5 gap-3 md:grid-cols-9">
          {QUICK.filter((item) => !item.permission || can(item.permission)).map((item) => (
            <button
              key={item.label}
              type="button"
              className="group flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-transparent p-3 transition hover:border-blue-100 hover:bg-blue-50/60 active:scale-95"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-50 to-sky-50 text-blue-600 transition group-hover:from-blue-600 group-hover:to-sky-500 group-hover:text-white">
                <item.icon size={18} />
              </span>
              <span className="text-xs font-medium text-slate-600">{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <ChartCard title="项目进度趋势" subtitle="近 6 个月任务与审批完成量" action={<span className="text-xs text-blue-600">近6个月</span>}>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={TREND} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Area type="monotone" dataKey="value" stroke="#2563EB" strokeWidth={3} fill="url(#trendFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="任务状态分布" subtitle="当前项目任务状态占比">
          <div className="flex h-[220px] items-center gap-4">
            <ResponsiveContainer width="55%" height="100%">
              <PieChart>
                <Pie data={STATUS} dataKey="value" innerRadius={48} outerRadius={78} paddingAngle={3}>
                  {STATUS.map((item) => <Cell key={item.name} fill={item.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2">
              {STATUS.map((item) => (
                <div key={item.name} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                  <span className="flex-1 text-slate-600">{item.name}</span>
                  <span className="font-semibold text-slate-900">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">我的任务</h2>
            <span className="text-xs text-slate-400">点击卡片查看详情</span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => setSelected(task)}
                className="cursor-pointer rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-800">{task.title}</p>
                  <StatusBadge
                    label={task.status === 'in_progress' ? '进行中' : '待处理'}
                    tone={task.status === 'in_progress' ? 'info' : 'warning'}
                  />
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400" style={{ width: `${task.progress}%` }} />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>进度 {task.progress}%</span>
                  <span>截止 {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '待定'}</span>
                  <Users size={14} />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-base font-semibold text-slate-900">项目预警</h2>
          <DataTable columns={columns} rows={ALERTS} rowKey={(row) => row.item} />
        </div>
      </section>

      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="h-full w-[420px] bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-400">任务详情</p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">{selected.title}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="cursor-pointer text-slate-400 hover:text-slate-700">关闭</button>
            </div>
            <p className="mt-5 text-sm leading-6 text-slate-600">{selected.description}</p>
            <div className="mt-6 space-y-3">
              <div className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm">
                <span className="text-slate-500">状态</span>
                <span className="font-medium text-slate-800">{selected.status}</span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm">
                <span className="text-slate-500">优先级</span>
                <span className="font-medium text-slate-800">{selected.priority}</span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm">
                <span className="text-slate-500">截止时间</span>
                <span className="font-medium text-slate-800">{selected.dueDate ? new Date(selected.dueDate).toLocaleDateString() : '待定'}</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
