import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Download, RefreshCw, RotateCcw } from 'lucide-react';
import { ChartCard, DataTable, type TableColumn } from '@erp/ui';
import type { ReportSummary } from '@erp/shared';
import { apiClient } from '../../api/client';
import { useAuth } from '../../auth/useAuth';

const FALLBACK: ReportSummary = {
  metrics: [
    { key: 'projects', label: '总项目数', value: 128, trend: 8.2 },
    { key: 'tasks', label: '完成任务', value: 356, trend: 12.4 },
    { key: 'pending', label: '待审批', value: 36, trend: -3.1 },
    { key: 'delay', label: '延期数量', value: 2, trend: -1.4 }
  ],
  trend: [
    { date: '07月', value: 38 },
    { date: '08月', value: 52 },
    { date: '09月', value: 46 },
    { date: '10月', value: 71 },
    { date: '11月', value: 66 },
    { date: '12月', value: 92 }
  ],
  statusDistribution: [
    { status: '进行中', count: 46 },
    { status: '待处理', count: 28 },
    { status: '已完成', count: 18 },
    { status: '已阻塞', count: 8 }
  ],
  details: [
    { id: 'PRJ-2026-018', projectName: '智慧园区建设项目', taskTitle: '基础施工图会审', status: 'in_progress', updatedAt: new Date('2026-12-02') },
    { id: 'PRJ-2026-021', projectName: '一期土建工程', taskTitle: '消防资料复核', status: 'todo', updatedAt: new Date('2026-12-01') },
    { id: 'PRJ-2026-025', projectName: '机电安装专项', taskTitle: '设备巡检记录', status: 'done', updatedAt: new Date('2026-11-30') }
  ],
  total: 3
};

const COLORS = ['#2563EB', '#0EA5E9', '#10B981', '#F59E0B'];

export function ReportsPage() {
  const { can } = useAuth();
  const [summary, setSummary] = useState(FALLBACK);
  const [project, setProject] = useState('全部项目');
  const [status, setStatus] = useState('全部状态');
  const [from, setFrom] = useState('2026-07-01');
  const [to, setTo] = useState('2026-12-31');

  useEffect(() => {
    const params = new URLSearchParams({ page: '1', pageSize: '50' });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    apiClient
      .get<ReportSummary>(`/reports/summary?${params.toString()}`)
      .then(setSummary)
      .catch((error: Error) => console.error('加载报表失败，使用演示数据', error));
  }, [from, to]);

  const columns: TableColumn<ReportSummary['details'][number]>[] = [
    { key: 'id', header: '编号', render: (row) => <span className="font-mono text-xs text-slate-500">{row.id}</span> },
    { key: 'project', header: '项目', render: (row) => <span className="font-medium text-slate-800">{row.projectName}</span> },
    { key: 'task', header: '任务', render: (row) => row.taskTitle },
    { key: 'status', header: '状态', render: (row) => row.status },
    { key: 'date', header: '更新时间', render: (row) => new Date(row.updatedAt).toLocaleDateString() }
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">报表中心</h1>
            <p className="mt-1 text-sm text-slate-500">按项目、时间和状态查询统计明细</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
              <RefreshCw size={15} /> 刷新
            </button>
            {can('report:export') ? (
              <button type="button" className="flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-3 py-2 text-sm font-semibold text-white shadow-md shadow-blue-500/20">
                <Download size={15} /> 导出报表
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500">项目</span>
            <select value={project} onChange={(event) => setProject(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:bg-white">
              <option>全部项目</option>
              <option>智慧园区建设项目</option>
              <option>一期土建工程</option>
              <option>机电安装专项</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500">状态</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:bg-white">
              <option>全部状态</option>
              <option>进行中</option>
              <option>待处理</option>
              <option>已完成</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500">开始时间</span>
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:bg-white" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500">结束时间</span>
            <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:bg-white" />
          </label>
        </div>
        <div className="mt-3 flex justify-end">
          <button type="button" onClick={() => { setProject('全部项目'); setStatus('全部状态'); setFrom('2026-07-01'); setTo('2026-12-31'); }} className="flex cursor-pointer items-center gap-1 text-xs text-blue-600 hover:underline">
            <RotateCcw size={13} /> 重置筛选
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.metrics.map((metric, index) => (
          <div key={metric.key} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">{metric.label}</span>
              <span className={`text-xs font-semibold ${metric.trend && metric.trend > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {metric.trend ? `${metric.trend > 0 ? '+' : ''}${metric.trend}%` : ''}
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">{metric.value}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400" style={{ width: `${45 + index * 12}%` }} />
            </div>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <ChartCard title="任务完成趋势" subtitle="月度完成情况">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={summary.trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="#2563EB" strokeWidth={3} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="状态分布" subtitle="当前任务状态占比">
          <div className="flex h-[200px] items-center gap-3">
            <ResponsiveContainer width="55%" height="100%">
              <PieChart>
                <Pie data={summary.statusDistribution} dataKey="count" innerRadius={42} outerRadius={70} paddingAngle={3}>
                  {summary.statusDistribution.map((item, index) => <Cell key={item.status} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2 text-xs">
              {summary.statusDistribution.map((item, index) => (
                <div key={item.status} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: COLORS[index % COLORS.length] }} />
                  <span className="flex-1 text-slate-600">{item.status}</span>
                  <span className="font-semibold text-slate-900">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

        <ChartCard title="项目进度" subtitle="重点项目完成度">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={summary.trend.slice(-4)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="value" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">明细数据</h2>
          <span className="text-xs text-slate-400">共 {summary.total} 条</span>
        </div>
        <DataTable columns={columns} rows={summary.details} rowKey={(row) => row.id} />
      </section>
    </div>
  );
}
