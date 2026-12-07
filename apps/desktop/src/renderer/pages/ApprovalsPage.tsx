import { useEffect, useState } from 'react';
import { CheckCircle2, Clock3, FileText, XCircle } from 'lucide-react';
import { DataTable, StatusBadge, type TableColumn } from '@erp/ui';
import type { ApprovalDto } from '@erp/shared';
import { apiClient } from '../../api/client';
import { useAuth } from '../../auth/useAuth';

const DEMO_APPROVALS: ApprovalDto[] = [
  {
    id: 'b1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    projectId: 'c1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    type: 'purchase',
    title: '第三季度电缆采购申请',
    summary: '采购低压电缆及配套附件，预算纳入本季度项目成本。',
    amount: 286500,
    status: 'pending',
    requesterId: 'a1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    version: 1,
    createdBy: 'a1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    createdAt: new Date('2026-12-01'),
    updatedAt: new Date('2026-12-02')
  },
  {
    id: 'b2f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    projectId: 'c1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    type: 'change',
    title: '施工组织设计变更申请',
    summary: '因现场条件变化，调整临时道路布置与材料堆场位置。',
    status: 'pending',
    requesterId: 'a1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    version: 1,
    createdBy: 'a1f8b6a0-6c1e-4a83-9c2f-1f1a2b3c4d5e',
    createdAt: new Date('2026-11-30'),
    updatedAt: new Date('2026-12-01')
  }
];

const TABS = ['待办', '已办', '我发起的', '抄送我的'];

export function ApprovalsPage() {
  const { can } = useAuth();
  const [tab, setTab] = useState('待办');
  const [rows, setRows] = useState(DEMO_APPROVALS);
  const [selected, setSelected] = useState<ApprovalDto | null>(DEMO_APPROVALS[0] ?? null);
  const [confirming, setConfirming] = useState<'approved' | 'rejected' | null>(null);

  useEffect(() => {
    apiClient
      .get<ApprovalDto[]>('/approvals?status=pending')
      .then((data) => {
        if (data.length) setRows(data);
      })
      .catch((error: Error) => console.error('加载审批失败，使用演示数据', error));
  }, []);

  const decide = (decision: 'approved' | 'rejected') => {
    if (!selected) return;
    apiClient
      .put<ApprovalDto>('/approvals/decide', {
        id: selected.id,
        version: selected.version,
        decision,
        comment: decision === 'approved' ? '同意，按计划执行。' : '请补充材料后重新提交。'
      })
      .then((updated) => {
        setRows((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        setSelected(updated);
        setConfirming(null);
      })
      .catch((error: Error) => {
        console.error('审批操作失败', error);
        setConfirming(null);
      });
  };

  const columns: TableColumn<ApprovalDto>[] = [
    { key: 'title', header: '单据标题', render: (row) => <span className="font-medium text-slate-800">{row.title}</span> },
    { key: 'type', header: '类型', render: (row) => <StatusBadge label={row.type} tone="info" /> },
    { key: 'amount', header: '金额', render: (row) => (row.amount ? `¥${Number(row.amount).toLocaleString()}` : '—') },
    {
      key: 'status',
      header: '状态',
      render: (row) => <StatusBadge label={row.status === 'pending' ? '待审批' : row.status} tone={row.status === 'pending' ? 'warning' : 'success'} />
    },
    { key: 'updatedAt', header: '更新时间', render: (row) => new Date(row.updatedAt).toLocaleDateString() }
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">审批中心</h1>
            <p className="mt-1 text-sm text-slate-500">集中处理项目采购、变更、费用等审批事项</p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-slate-100 p-1">
            {TABS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-medium transition ${tab === item ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{tab}列表</h2>
            <span className="text-xs text-slate-400">共 {rows.length} 条</span>
          </div>
          <div onClickCapture={(event) => {
            const row = (event.target as HTMLElement).closest('tr');
            const index = row ? Array.from(row.parentElement?.children ?? []).indexOf(row) : -1;
            if (index >= 0) setSelected(rows[index] ?? null);
          }}>
            <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          {selected ? (
            <>
              <div className="flex items-center gap-2 text-blue-600">
                <FileText size={17} />
                <span className="text-sm font-semibold">审批详情</span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{selected.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{selected.summary}</p>
              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-500">金额</span>
                  <span className="font-semibold text-slate-900">{selected.amount ? `¥${Number(selected.amount).toLocaleString()}` : '—'}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-500">发起人</span>
                  <span className="font-medium text-slate-800">张经理</span>
                </div>
                <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-500">截止时间</span>
                  <span className="font-medium text-slate-800">2026-12-08</span>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500">流程节点</p>
                <div className="mt-3 space-y-3">
                  {['发起申请', '项目经理审批', '财务复核', '归档完成'].map((step, index) => (
                    <div key={step} className="flex items-center gap-3 text-sm">
                      <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${index === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                        {index + 1}
                      </span>
                      <span className={index === 0 ? 'font-medium text-slate-800' : 'text-slate-500'}>{step}</span>
                      {index === 0 ? <CheckCircle2 size={15} className="ml-auto text-emerald-500" /> : <Clock3 size={15} className="ml-auto text-slate-300" />}
                    </div>
                  ))}
                </div>
              </div>

              {can('approval:decide') ? (
                confirming ? (
                  <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    确认要{confirming === 'approved' ? '同意' : '驳回'}该审批吗？
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => decide(confirming)} className="cursor-pointer rounded-lg bg-amber-500 px-3 py-1.5 font-medium text-white">确认</button>
                      <button type="button" onClick={() => setConfirming(null)} className="cursor-pointer rounded-lg bg-white px-3 py-1.5 text-slate-600">取消</button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => setConfirming('approved')} className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-500/20">
                      <CheckCircle2 size={16} /> 同意
                    </button>
                    <button type="button" onClick={() => setConfirming('rejected')} className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-3 text-sm font-semibold text-rose-600">
                      <XCircle size={16} /> 驳回
                    </button>
                  </div>
                )
              ) : (
                <p className="mt-6 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">当前角色只有审批查看权限。</p>
              )}
            </>
          ) : (
            <div className="py-20 text-center text-sm text-slate-400">请选择一条审批记录</div>
          )}
        </section>
      </div>
    </div>
  );
}
