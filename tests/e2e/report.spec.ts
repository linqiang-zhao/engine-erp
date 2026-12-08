import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('erp.accessToken', 'test-token'));
  await page.route('**/api/auth/me', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      id: '00000000-0000-4000-8000-000000000001',
      email: 'admin@erp.local',
      displayName: '张经理',
      role: 'admin',
      active: true,
      mfaEnabled: false,
      permissions: ['board:view', 'approval:view', 'report:view', 'settings:view', 'report:export']
    })
  }));
});

test('报表页展示指标与趋势图', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '报表' }).click();
  await expect(page.getByRole('heading', { name: '报表查询' })).toBeVisible();
  await expect(page.getByText('总项目数')).toBeVisible();
  await expect(page.getByText('任务完成趋势')).toBeVisible();
});
