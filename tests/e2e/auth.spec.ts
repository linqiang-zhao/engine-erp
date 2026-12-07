import { expect, test } from '@playwright/test';

test.describe('登录入口', () => {
  test('未登录时显示登录页', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: '工程项目管理系统' })).toBeVisible();
    await expect(page.getByRole('button', { name: '登录系统' })).toBeVisible();
  });

  test('已登录时进入看板', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('erp.accessToken', 'test-token'));
    await page.route('**/api/auth/me', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: '00000000-0000-4000-8000-000000000001',
        email: 'admin@erp.local',
        displayName: '张经理',
        role: 'admin',
        mfaEnabled: false,
        permissions: ['board:view', 'approval:view', 'report:view', 'settings:view']
      })
    }));
    await page.goto('/');
    await expect(page.getByText('项目进展尽在掌握')).toBeVisible();
  });

  test('切换用户和退出登录都返回登录页', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('erp.accessToken', 'test-token'));
    await page.route('**/api/auth/me', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: '00000000-0000-4000-8000-000000000001',
        email: 'admin@erp.local',
        displayName: '张经理',
        role: 'admin',
        mfaEnabled: false,
        permissions: ['board:view', 'approval:view', 'report:view', 'settings:view']
      })
    }));
    await page.goto('/');
    await page.getByRole('button', { name: '用户菜单' }).click();
    await page.getByRole('button', { name: '切换用户' }).click();
    await expect(page.getByRole('button', { name: '登录系统' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('erp.accessToken'))).toBeNull();
  });

  test('退出登录后返回登录页', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('erp.accessToken', 'test-token'));
    await page.route('**/api/auth/me', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: '00000000-0000-4000-8000-000000000001',
        email: 'admin@erp.local',
        displayName: '张经理',
        role: 'admin',
        mfaEnabled: false,
        permissions: ['board:view', 'approval:view', 'report:view', 'settings:view']
      })
    }));
    await page.goto('/');
    await page.getByRole('button', { name: '用户菜单' }).click();
    await page.getByRole('button', { name: '退出登录' }).click();
    await expect(page.getByRole('button', { name: '登录系统' })).toBeVisible();
  });
});
