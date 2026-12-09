import { useEffect, useState } from 'react';
import {
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grow,
  MenuItem,
  Select,
  TextField
} from '@mui/material';
import { Clock, FileText, Plus } from 'lucide-react';
import { showToast, type FormDefinitionDto, type FormField, type FormSubmissionDto } from '@erp/shared';
import { apiClient } from '../../api/client';
import { useAuth } from '../../auth/useAuth';

export type OaTab = '我的申请' | 'OA审批' | '表单管理';

type FieldValue = string | number | boolean | null;
type FormDataMap = Record<string, FieldValue>;

const FIELD_TYPE_OPTIONS = [
  { value: 'text', label: '单行文本' },
  { value: 'textarea', label: '多行文本' },
  { value: 'number', label: '数字' },
  { value: 'date', label: '日期' },
  { value: 'select', label: '下拉选择' }
] as const;

const STATUS_TAG: Record<string, { color: 'info' | 'success' | 'error' | 'default'; label: string }> = {
  pending: { color: 'info', label: '待审批' },
  approved: { color: 'success', label: '已通过' },
  rejected: { color: 'error', label: '已驳回' },
  cancelled: { color: 'default', label: '已取消' }
};

const emptyFormDraft = { key: '', title: '', description: '', fields: [] as FormFieldDraft[] };

function loadingIcon(loading: boolean) {
  return loading ? <CircularProgress size={14} color="inherit" /> : null;
}

const dialogSlots = { transition: Grow };
const dialogSlotProps = {
  transition: {
    timeout: { enter: 240, exit: 180 },
    easing: {
      enter: 'cubic-bezier(0.34, 1.2, 0.64, 1)',
      exit: 'cubic-bezier(0.4, 0, 1, 1)'
    }
  }
};

interface FormFieldDraft {
  key: string;
  label: string;
  type: FormField['type'];
  required: boolean;
  options: string[];
}

function renderStatusTag(status: string) {
  const meta = STATUS_TAG[status] ?? STATUS_TAG.pending;
  return <Chip size="small" variant="outlined" color={meta.color} label={meta.label} />;
}

function formatValue(value: FieldValue): string {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
}

function renderDynamicField(
  field: FormField,
  value: FieldValue,
  onChange: (value: FieldValue) => void
) {
  switch (field.type) {
    case 'textarea':
      return (
        <TextField
          size="small"
          fullWidth
          multiline
          minRows={3}
          slotProps={{ htmlInput: { maxLength: 1000 } }}
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder ?? `请输入${field.label}`}
        />
      );
    case 'number':
      return (
        <TextField
          size="small"
          fullWidth
          type="number"
          value={typeof value === 'number' ? value : ''}
          onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}
          placeholder={field.placeholder ?? `请输入${field.label}`}
        />
      );
    case 'date':
      return (
        <TextField
          size="small"
          fullWidth
          type="date"
          slotProps={{ inputLabel: { shrink: true } }}
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    case 'select':
      return (
        <Select
          size="small"
          fullWidth
          displayEmpty
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(String(event.target.value))}
        >
          <MenuItem value="" disabled>{field.placeholder ?? `请选择${field.label}`}</MenuItem>
          {(field.options ?? []).map((option) => (
            <MenuItem key={option} value={option}>{option}</MenuItem>
          ))}
        </Select>
      );
    default:
      return (
        <TextField
          size="small"
          fullWidth
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder ?? `请输入${field.label}`}
        />
      );
  }
}

export function OaPage({ tab = '我的申请' }: { tab?: OaTab }) {
  const { can, user } = useAuth();
  const [forms, setForms] = useState<FormDefinitionDto[]>([]);
  const [submissions, setSubmissions] = useState<FormSubmissionDto[]>([]);

  const [activeFormKey, setActiveFormKey] = useState('');
  const [fillData, setFillData] = useState<FormDataMap>({});
  const [submitting, setSubmitting] = useState(false);

  const [decision, setDecision] = useState<{ id: string; version: number } | null>(null);
  const [decisionComment, setDecisionComment] = useState('');
  const [deciding, setDeciding] = useState(false);

  const [designerOpen, setDesignerOpen] = useState(false);
  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  const [formSaving, setFormSaving] = useState(false);
  const [formDraft, setFormDraft] = useState(emptyFormDraft);
  const notify = (text: string) => showToast(text, 'success');

  const loadForms = () => {
    apiClient.get<FormDefinitionDto[]>('/oa/forms')
      .then((rows) => {
        setForms(rows);
        setActiveFormKey((current) => {
          if (current && rows.some((row) => row.key === current && row.active)) return current;
          return rows.find((row) => row.active)?.key ?? '';
        });
      })
      .catch((error: Error) => console.error(error));
  };

  const loadSubmissions = (scope: 'mine' | 'approvals') => {
    apiClient.get<FormSubmissionDto[]>(`/oa/submissions?scope=${scope}`)
      .then(setSubmissions)
      .catch((error: Error) => console.error(error));
  };

  useEffect(() => {
    if (!can('oa:view')) return;
    loadForms();
    loadSubmissions(tab === 'OA审批' ? 'approvals' : 'mine');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, can]);

  const activeForm = forms.find((item) => item.key === activeFormKey && item.active);

  const resetFill = () => {
    setFillData({});
  };

  const submitForm = async () => {
    if (!activeForm) return;
    for (const field of activeForm.fields) {
      const value = fillData[field.key];
      if (field.required && (value === undefined || value === null || value === '')) {
        showToast(`请填写「${field.label}」`, 'error');
        return;
      }
    }
    setSubmitting(true);
    try {
      await apiClient.post('/oa/submissions', { formKey: activeForm.key, data: fillData });
      setFillData({});
      notify('申请已提交，等待审批');
      loadSubmissions('mine');
    } catch (error) {
      showToast((error as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openDecide = (item: FormSubmissionDto) => {
    setDecision({ id: item.id, version: item.version });
    setDecisionComment('');
  };

  const decideSubmission = async (action: 'approved' | 'rejected') => {
    if (!decision) return;
    setDeciding(true);
    try {
      await apiClient.put('/oa/submissions/decide', {
        id: decision.id,
        version: decision.version,
        decision: action,
        comment: decisionComment || undefined
      });
      setDecision(null);
      setDecisionComment('');
      notify(action === 'approved' ? '已同意该申请' : '已驳回该申请');
      loadSubmissions('approvals');
    } catch (error) {
      showToast((error as Error).message, 'error');
    } finally {
      setDeciding(false);
    }
  };

  const openCreateForm = () => {
    setEditingFormId(null);
    setFormDraft({ key: '', title: '', description: '', fields: [{ key: '', label: '', type: 'text', required: false, options: [] }] });
    setDesignerOpen(true);
  };

  const openEditForm = (item: FormDefinitionDto) => {
    setEditingFormId(item.id);
    setFormDraft({
      key: item.key,
      title: item.title,
      description: item.description ?? '',
      fields: item.fields.map((field) => ({ ...field, options: field.options ?? [] }))
    });
    setDesignerOpen(true);
  };

  const updateDraftField = (index: number, patch: Partial<FormFieldDraft>) => {
    setFormDraft((current) => ({
      ...current,
      fields: current.fields.map((field, i) => (i === index ? { ...field, ...patch } : field))
    }));
  };

  const saveForm = async () => {
    if (!formDraft.title.trim()) return showToast('请输入表单名称', 'error');
    if (!editingFormId && !/^[a-z][a-z0-9_]*$/.test(formDraft.key)) {
      return showToast('表单标识只能包含小写字母、数字和下划线，且以字母开头', 'error');
    }
    if (!formDraft.fields.length) return showToast('至少添加一个字段', 'error');
    for (const field of formDraft.fields) {
      if (!field.label.trim()) return showToast('每个字段都需要填写名称', 'error');
      if (!field.key.trim()) return showToast('每个字段都需要填写标识', 'error');
      if (field.type === 'select' && field.options.filter(Boolean).length === 0) {
        return showToast(`「${field.label}」需要至少一个下拉选项`, 'error');
      }
    }
    setFormSaving(true);
    try {
      const payloadFields = formDraft.fields.map((field) => ({
        key: field.key.trim(),
        label: field.label.trim(),
        type: field.type,
        required: field.required,
        options: field.type === 'select' ? field.options.filter(Boolean) : undefined
      }));
      const result = editingFormId
        ? await apiClient.patch<FormDefinitionDto>(`/oa/forms/${editingFormId}`, {
            version: forms.find((item) => item.id === editingFormId)?.version ?? 1,
            title: formDraft.title.trim(),
            description: formDraft.description.trim() || undefined,
            fields: payloadFields
          })
        : await apiClient.post<FormDefinitionDto>('/oa/forms', {
            key: formDraft.key.trim(),
            title: formDraft.title.trim(),
            description: formDraft.description.trim() || undefined,
            fields: payloadFields
          });
      setForms((current) => editingFormId
        ? current.map((item) => (item.id === editingFormId ? { ...item, ...result } : item))
        : [...current, result]);
      setDesignerOpen(false);
      notify(editingFormId ? '表单定义已更新' : `表单「${result.title}」已创建`);
    } catch (error) {
      showToast((error as Error).message, 'error');
    } finally {
      setFormSaving(false);
    }
  };

  const toggleFormActive = async (item: FormDefinitionDto) => {
    try {
      const result = await apiClient.patch<FormDefinitionDto>(`/oa/forms/${item.id}`, {
        version: item.version,
        active: !item.active
      });
      setForms((current) => current.map((row) => (row.id === item.id ? { ...row, ...result } : row)));
      notify(result.active ? `表单「${item.title}」已启用` : `表单「${item.title}」已停用`);
    } catch (error) {
      showToast((error as Error).message, 'error');
    }
  };

  const renderMyApplications = () => (
    <div className="space-y-5">
      {can('oa:submit') ? (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900">发起申请</h2>
              <p className="mt-1 text-xs text-slate-500">选择 OA 表单，按字段填写后提交</p>
            </div>
            <Select
              size="small"
              displayEmpty
              value={activeFormKey}
              onChange={(event) => { setActiveFormKey(String(event.target.value)); resetFill(); }}
              sx={{ minWidth: 224 }}
            >
              <MenuItem value="" disabled>选择表单</MenuItem>
              {forms.filter((item) => item.active).map((item) => (
                <MenuItem key={item.key} value={item.key}>{item.title}</MenuItem>
              ))}
            </Select>
          </div>

          {activeForm ? (
            <div className="mt-5 space-y-4">
              {activeForm.description ? (
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">{activeForm.description}</p>
              ) : null}
              {activeForm.fields.map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1.5 block text-xs font-medium text-slate-600">
                    {field.label}
                    {field.required ? <span className="ml-0.5 text-rose-500">*</span> : null}
                  </span>
                  {renderDynamicField(field, fillData[field.key] ?? null, (value) => (
                    setFillData((current) => ({ ...current, [field.key]: value }))
                  ))}
                </label>
              ))}
              <div className="flex justify-end">
                <Button variant="contained" disabled={submitting} startIcon={loadingIcon(submitting)} onClick={submitForm}>
                  提交申请
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-400">暂无可用表单，请联系管理员在「OA 办公 → 表单管理」中创建</p>
          )}
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
        <div className="mb-4 flex items-baseline gap-2">
          <h2 className="text-base font-semibold text-slate-900">我的提交记录</h2>
          <span className="text-xs text-slate-400">共 {submissions.length} 条</span>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">表单</th>
                <th className="whitespace-nowrap px-4 py-3">申请内容</th>
                <th className="whitespace-nowrap px-4 py-3">状态</th>
                <th className="whitespace-nowrap px-4 py-3">审批意见</th>
                <th className="whitespace-nowrap px-4 py-3">提交时间</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{item.formTitle}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <div className="max-w-[280px] space-y-0.5">
                      {(item.formKey === activeFormKey ? activeForm?.fields : undefined)?.map((field) => (
                        <div key={field.key} className="flex gap-2 text-xs">
                          <span className="shrink-0 text-slate-400">{field.label}</span>
                          <span className="truncate">{formatValue(item.data[field.key] ?? null)}</span>
                        </div>
                      )) ?? Object.entries(item.data).map(([key, value]) => (
                        <div key={key} className="flex gap-2 text-xs">
                          <span className="shrink-0 text-slate-400">{key}</span>
                          <span className="truncate">{formatValue(value)}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{renderStatusTag(item.status)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {item.decisionComment ?? '—'}
                    {item.decidedByName ? <div className="text-slate-400">审批人：{item.decidedByName}</div> : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                    {new Date(item.createdAt).toLocaleString('zh-CN')}
                  </td>
                </tr>
              ))}
              {submissions.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">暂无提交记录</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );

  const renderApprovals = () => {
    const pending = submissions.filter((item) => item.status === 'pending');
    const decided = submissions.filter((item) => item.status !== 'pending');
    return (
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-semibold text-slate-900">待我审批</h2>
            <span className="text-xs text-slate-400">{pending.length} 条待处理</span>
          </div>
          <div className="mt-4 space-y-3">
            {pending.map((item) => (
              <article key={item.id} className="rounded-xl border border-slate-100 p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">{item.formTitle}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      申请人：{item.submitterName ?? '—'} · {new Date(item.createdAt).toLocaleString('zh-CN')}
                    </p>
                  </div>
                  {renderStatusTag(item.status)}
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
                  {Object.entries(item.data).map(([key, value]) => (
                    <div key={key} className="flex gap-2 text-xs">
                      <span className="shrink-0 text-slate-400">{key}</span>
                      <span className="break-all">{formatValue(value)}</span>
                    </div>
                  ))}
                </div>
                {decision?.id === item.id ? (
                  <div className="mt-3 space-y-2">
                    <TextField size="small" fullWidth value={decisionComment} onChange={(event) => setDecisionComment(event.target.value)} placeholder="审批意见（可选）" />
                    <div className="flex justify-end gap-2">
                      <Button size="small" disabled={deciding} onClick={() => setDecision(null)}>取消</Button>
                      <Button size="small" variant="outlined" color="error" disabled={deciding} startIcon={loadingIcon(deciding)} onClick={() => void decideSubmission('rejected')}>驳回</Button>
                      <Button size="small" variant="contained" disabled={deciding} startIcon={loadingIcon(deciding)} onClick={() => void decideSubmission('approved')}>同意</Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex justify-end">
                    <Button size="small" variant="contained" onClick={() => openDecide(item)}>处理</Button>
                  </div>
                )}
              </article>
            ))}
            {pending.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-400">暂无待审批申请</p>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">已处理记录</h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">表单</th>
                  <th className="whitespace-nowrap px-4 py-3">申请人</th>
                  <th className="whitespace-nowrap px-4 py-3">状态</th>
                  <th className="whitespace-nowrap px-4 py-3">审批意见</th>
                  <th className="whitespace-nowrap px-4 py-3">审批人</th>
                </tr>
              </thead>
              <tbody>
                {decided.map((item) => (
                  <tr key={item.id} className="border-t border-slate-100">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{item.formTitle}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{item.submitterName ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3">{renderStatusTag(item.status)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{item.decisionComment ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{item.decidedByName ?? '—'}</td>
                  </tr>
                ))}
                {decided.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">暂无已处理记录</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  };

  const renderFormManagement = () => (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900">表单管理</h2>
          <p className="mt-1 text-xs text-slate-500">定义 OA 动态表单的字段结构，启用后即可发起申请</p>
        </div>
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreateForm}>新建表单</Button>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-100">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="whitespace-nowrap px-4 py-3">表单名称</th>
              <th className="whitespace-nowrap px-4 py-3">标识</th>
              <th className="whitespace-nowrap px-4 py-3">字段数</th>
              <th className="whitespace-nowrap px-4 py-3">状态</th>
              {can('oa:form:manage') ? <th className="whitespace-nowrap px-4 py-3">操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {forms.map((item) => (
              <tr key={item.id} className="border-t border-slate-100">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileText size={14} className="shrink-0 text-blue-600" />
                    <span className="whitespace-nowrap font-medium text-slate-800">{item.title}</span>
                  </div>
                  {item.description ? <p className="mt-1 max-w-[280px] truncate text-xs text-slate-400">{item.description}</p> : null}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-500">{item.key}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{item.fields.length}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <Chip size="small" variant="outlined" color={item.active ? 'success' : 'default'} label={item.active ? '已启用' : '已停用'} />
                </td>
                {can('oa:form:manage') ? (
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex gap-1.5">
                      <Button size="small" variant="outlined" onClick={() => openEditForm(item)}>编辑</Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color={item.active ? 'error' : 'primary'}
                        onClick={() => void toggleFormActive(item)}
                      >
                        {item.active ? '停用' : '启用'}
                      </Button>
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
            {forms.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">暂无表单定义</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <Dialog
        open={designerOpen}
        onClose={() => { if (!formSaving) setDesignerOpen(false); }}
        maxWidth="md"
        fullWidth
        slots={dialogSlots}
        slotProps={dialogSlotProps}
        transitionDuration={{ enter: 240, exit: 180 }}
      >
        <DialogTitle>{editingFormId ? '编辑表单' : '新建表单'}</DialogTitle>
        <DialogContent>
          <div className="mt-1 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">表单名称</span>
              <TextField size="small" fullWidth value={formDraft.title} onChange={(event) => setFormDraft({ ...formDraft, title: event.target.value })} placeholder="如：请假申请" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">表单标识（创建后不可改）</span>
              <TextField
                size="small"
                fullWidth
                value={formDraft.key}
                onChange={(event) => setFormDraft({ ...formDraft, key: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                disabled={Boolean(editingFormId)}
                placeholder="如：leave_request"
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">描述（可选）</span>
            <TextField size="small" fullWidth value={formDraft.description} onChange={(event) => setFormDraft({ ...formDraft, description: event.target.value })} placeholder="表单用途说明" />
          </label>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">字段设计</span>
              <Button
                size="small"
                variant="outlined"
                startIcon={<Plus size={14} />}
                onClick={() => setFormDraft((current) => ({
                  ...current,
                  fields: [...current.fields, { key: '', label: '', type: 'text', required: false, options: [] }]
                }))}
              >
                添加字段
              </Button>
            </div>
            <div className="space-y-3">
              {formDraft.fields.map((field, index) => (
                <div key={index} className="rounded-xl border border-slate-100 p-3">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <TextField
                      size="small"
                      fullWidth
                      value={field.label}
                      onChange={(event) => updateDraftField(index, { label: event.target.value })}
                      placeholder="字段名称"
                    />
                    <TextField
                      size="small"
                      fullWidth
                      value={field.key}
                      onChange={(event) => updateDraftField(index, { key: event.target.value.replace(/[^a-zA-Z0-9_]/g, '') })}
                      disabled={Boolean(editingFormId)}
                      placeholder="字段标识"
                    />
                    <Select
                      size="small"
                      fullWidth
                      value={field.type}
                      onChange={(event) => updateDraftField(index, { type: event.target.value as FormFieldDraft['type'] })}
                    >
                      {FIELD_TYPE_OPTIONS.map((option) => (
                        <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                      ))}
                    </Select>
                    <div className="flex items-center justify-end gap-2">
                      <label className="flex cursor-pointer items-center gap-1 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(event) => updateDraftField(index, { required: event.target.checked })}
                          className="accent-blue-600"
                        />
                        必填
                      </label>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        disabled={formDraft.fields.length <= 1}
                        onClick={() => setFormDraft((current) => ({
                          ...current,
                          fields: current.fields.filter((_, i) => i !== index)
                        }))}
                      >
                        删除
                      </Button>
                    </div>
                  </div>
                  {field.type === 'select' ? (
                    <TextField
                      size="small"
                      fullWidth
                      className="mt-2"
                      value={field.options.join('，')}
                      onChange={(event) => updateDraftField(index, { options: event.target.value.split(/[，,]/).map((option) => option.trim()) })}
                      placeholder="下拉选项，用中文逗号分隔"
                    />
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          </div>
        </DialogContent>
        <DialogActions>
          <Button disabled={formSaving} onClick={() => setDesignerOpen(false)}>取消</Button>
          <Button variant="contained" disabled={formSaving} startIcon={loadingIcon(formSaving)} onClick={saveForm}>
            {editingFormId ? '保存修改' : '创建表单'}
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-slate-900">OA 办公</h1>
            <p className="mt-1 text-sm text-slate-500">动态表单、申请提交与审批处理</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500">
            <Clock size={14} /> 当前登录：{user?.displayName ?? '—'}
          </div>
        </div>
      </section>


      {tab === '我的申请' ? renderMyApplications() : null}
      {tab === 'OA审批' ? renderApprovals() : null}
      {tab === '表单管理' ? renderFormManagement() : null}
    </div>
  );
}
