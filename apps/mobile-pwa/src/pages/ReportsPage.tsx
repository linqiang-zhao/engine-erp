import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarDays, Download } from 'lucide-react';

const DATA = [
  { month: '08月', value: 52 },
  { month: '09月', value: 46 },
  { month: '10月', value: 71 },
  { month: '11月', value: 66 },
  { month: '12月', value: 92 }
];

const METRICS = [
  { label: '总项目数', value: '128', color: 'text-blue-600' },
  { label: '完成任务', value: '356', color: 'text-emerald-600' },
  { label: '待审批', value: '36', color: 'text-amber-600' },
  { label: '延期数量', value: '2', color: 'text-rose-600' }
];

export function ReportsPage() {
  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">报表查询</h1>
          <p className="mt-1 text-xs text-slate-500">项目进度与审批效率分析</p>
        </div>
        <button type="button" className="flex cursor-pointer items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white">
          <Download size={14} /> 导出
        </button>
      </div>

      <button type="button" className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
        <CalendarDays size={16} className="text-blue-500" />
        2026-07-01 至 2026-12-31
      </button>

      <section className="grid grid-cols-2 gap-3">
        {METRICS.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <p className="text-xs text-slate-500">{item.label}</p>
            <p className={`mt-2 text-2xl font-bold ${item.color}`}>{item.value}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">任务完成趋势</h2>
        <div className="mt-4 h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748B' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="value" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">明细摘要</h2>
        <div className="mt-3 space-y-3">
          {[
            { name: '智慧园区建设项目', value: '42 项任务' },
            { name: '一期土建工程', value: '28 项任务' },
            { name: '机电安装专项', value: '19 项任务' }
          ].map((item) => (
            <div key={item.name} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
              <span className="text-slate-700">{item.name}</span>
              <span className="font-medium text-slate-900">{item.value}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
