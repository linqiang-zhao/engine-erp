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
      permissions: ['board:view', 'approval:view', 'report:view', 'settings:view', 'approval:decide', 'report:export']
    })
  }));
});

test('看板展示 KPI 与任务卡片', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('上午好，张经理')).toBeVisible();
  await expect(page.getByText('在建项目')).toBeVisible();
  await expect(page.getByText('基础施工图会审')).toBeVisible();
});

test('底部导航包含看板、审批、报表', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('nav').getByRole('button', { name: '看板' })).toBeVisible();
  await expect(page.locator('nav').getByRole('button', { name: /审批/ })).toBeVisible();
  await expect(page.locator('nav').getByRole('button', { name: '报表' })).toBeVisible();
  await expect(page.locator('nav').getByRole('button', { name: '用户中心' })).toBeVisible();
});
