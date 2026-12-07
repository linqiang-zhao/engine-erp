import { ArrowUpRight, ClipboardCheck, FolderKanban, ScanLine } from 'lucide-react';

const KPIS = [
  { label: '在建项目', value: '12', trend: '+8.2%', color: 'from-blue-600 to-sky-500' },
  { label: '待审批', value: '3', trend: '-2', color: 'from-emerald-500 to-teal-400' },
  { label: '风险预警', value: '2', trend: '-1', color: 'from-amber-500 to-orange-500' }
];

const TASKS = [
  { title: '基础施工图会审', project: '智慧园区建设项目', status: '进行中', progress: 45, color: 'bg-blue-500' },
  { title: '第三季度采购审批', project: '物资采购专项', status: '待处理', progress: 0, color: 'bg-amber-500' },
  { title: '现场安全巡检', project: '一期土建工程', status: '已完成', progress: 100, color: 'bg-emerald-500' }
];

const QUICK = [
  { label: '新建项目', icon: FolderKanban },
  { label: '待办审批', icon: ClipboardCheck },
  { label: '现场巡检', icon: ScanLine }
];

export function BoardPage() {
  return (
    <div className="space-y-4 p-4">
      <section className="rounded-2xl bg-gradient-to-r from-blue-600 to-sky-500 p-5 text-white shadow-lg shadow-blue-500/20">
        <p className="text-xs text-blue-100">上午好，张经理 👋</p>
        <h1 className="mt-2 text-xl font-bold">项目进展尽在掌握</h1>
        <p className="mt-2 text-xs leading-5 text-blue-100">今日 3 项审批待处理，2 个项目需要关注风险。</p>
        <div className="mt-4 flex gap-2">
          {QUICK.map((item) => (
            <button key={item.label} type="button" className="flex flex-1 cursor-pointer flex-col items-center gap-1 rounded-xl bg-white/15 py-3 backdrop-blur active:scale-95">
              <item.icon size={18} />
              <span className="text-xs">{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3">
        {KPIS.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
            <div className={`grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br ${item.color} text-white`}>
              <ArrowUpRight size={15} />
            </div>
            <p className="mt-3 text-xl font-bold text-slate-900">{item.value}</p>
            <p className="text-xs text-slate-500">{item.label}</p>
            <p className="mt-1 text-[10px] font-medium text-emerald-600">{item.trend}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">我的任务</h2>
          <span className="text-xs text-blue-600">查看全部</span>
        </div>
        <div className="space-y-3">
          {TASKS.map((task) => (
            <div key={task.title} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{task.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{task.project}</p>
                </div>
                <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-medium text-blue-600">{task.status}</span>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${task.color}`} style={{ width: `${task.progress}%` }} />
                </div>
                <span className="text-xs font-medium text-slate-600">{task.progress}%</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
