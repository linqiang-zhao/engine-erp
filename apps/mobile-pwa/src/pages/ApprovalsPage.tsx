import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

const ITEMS = [
  { id: 'AP-2026-018', title: '第三季度电缆采购申请', project: '智慧园区建设项目', amount: '¥286,500', type: '采购审批' },
  { id: 'AP-2026-021', title: '施工组织设计变更', project: '一期土建工程', amount: '—', type: '变更审批' },
  { id: 'AP-2026-025', title: '现场巡检整改费用', project: '机电安装专项', amount: '¥12,800', type: '费用审批' }
];

const TABS = ['待办', '已办', '我发起'];

export function ApprovalsPage() {
  const [tab, setTab] = useState('待办');
  const [decided, setDecided] = useState<Record<string, 'approved' | 'rejected'>>({});

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">审批中心</h1>
        <p className="mt-1 text-xs text-slate-500">快速处理项目审批事项</p>
      </div>

      <div className="flex gap-2 rounded-full bg-white p-1 shadow-sm">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`flex-1 cursor-pointer rounded-full py-2 text-xs font-medium transition ${tab === item ? 'bg-blue-600 text-white shadow' : 'text-slate-500'}`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {ITEMS.map((item) => (
          <div key={item.id} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-sky-50 px-2 py-1 text-[10px] font-medium text-sky-600">{item.type}</span>
                <h2 className="mt-2 text-sm font-semibold text-slate-800">{item.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{item.project} · {item.id}</p>
              </div>
              <span className="text-sm font-bold text-slate-900">{item.amount}</span>
            </div>

            {decided[item.id] ? (
              <div className="mt-4 rounded-xl bg-emerald-50 p-2 text-center text-xs font-medium text-emerald-700">
                {decided[item.id] === 'approved' ? '已同意' : '已驳回'}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDecided((current) => ({ ...current, [item.id]: 'approved' }))}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-white"
                >
                  <CheckCircle2 size={15} /> 同意
                </button>
                <button
                  type="button"
                  onClick={() => setDecided((current) => ({ ...current, [item.id]: 'rejected' }))}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-semibold text-rose-600"
                >
                  <XCircle size={15} /> 驳回
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
