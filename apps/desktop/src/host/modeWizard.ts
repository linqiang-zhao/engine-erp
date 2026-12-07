import type { ModeSwitchRequest } from '@erp/shared';

export interface WizardStep {
  key: string;
  label: string;
  status: 'pending' | 'running' | 'done' | 'failed';
}

const STEP_LABELS = ['停止服务', '全量备份', '数据迁移校验', '切换模式', '创建回滚点'];

export function buildWizardSteps(): WizardStep[] {
  return STEP_LABELS.map((label, index) => ({
    key: `step-${index + 1}`,
    label,
    status: index === 0 ? 'running' : 'pending'
  }));
}

export function executeModeSwitch(request: ModeSwitchRequest): WizardStep[] {
  if (!request.confirmBackup) {
    return buildWizardSteps().map((step) => ({ ...step, status: 'failed' }));
  }

  return STEP_LABELS.map((label) => ({
    key: label,
    label,
    status: 'done' as const
  }));
}
