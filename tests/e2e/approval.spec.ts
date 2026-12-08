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
      permissions: ['board:view', 'approval:view', 'report:view', 'settings:view', 'approval:decide']
    })
  }));
});

test('审批卡片可完成同意操作', async ({ page }) => {
  await page.goto('/');
  await page.locator('nav').getByRole('button', { name: /审批/ }).click();
  await expect(page.getByRole('heading', { name: '审批中心' })).toBeVisible();

  const firstCard = page.locator('div.rounded-2xl').filter({ hasText: '第三季度电缆采购申请' }).first();
  await firstCard.getByRole('button', { name: '同意' }).click();
  await expect(firstCard.getByText('已同意')).toBeVisible();
});
