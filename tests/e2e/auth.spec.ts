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
        active: true,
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
        active: true,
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
        active: true,
        mfaEnabled: false,
        permissions: ['board:view', 'approval:view', 'report:view', 'settings:view']
      })
    }));
    await page.goto('/');
    await page.getByRole('button', { name: '用户菜单' }).click();
    await page.getByRole('button', { name: '退出登录' }).click();
    await expect(page.getByRole('button', { name: '登录系统' })).toBeVisible();
  });

  test('超级管理员登录成功后可以看到全部菜单', async ({ page }) => {
    await page.addInitScript(() => {
      let loggedIn = false;
      const originalFetch = window.fetch.bind(window);
      const jsonHeaders = { 'content-type': 'application/json' };

      window.fetch = async (input, init) => {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof Request
              ? input.url
              : input.toString();

        if (url.endsWith('/api/auth/me')) {
          if (!loggedIn) {
            return new Response('{}', { status: 401, headers: jsonHeaders });
          }
          return new Response(JSON.stringify({
            id: '00000000-0000-4000-8000-000000000002',
            email: 'superadmin@erp.local',
            phone: '13800000002',
            displayName: '超级管理员',
            role: 'super_admin',
            active: true,
            mfaEnabled: false,
            permissions: []
          }), { status: 200, headers: jsonHeaders });
        }

        if (url.endsWith('/api/auth/login')) {
          loggedIn = true;
          return new Response(JSON.stringify({
            accessToken: 'test-token',
            refreshToken: 'test-refresh',
            expiresIn: 900,
            user: {
              id: '00000000-0000-4000-8000-000000000002',
              email: 'superadmin@erp.local',
              phone: '13800000002',
              displayName: '超级管理员',
              role: 'super_admin',
              active: true,
              mfaEnabled: false
            }
          }), { status: 200, headers: jsonHeaders });
        }

        return originalFetch(input, init);
      };
    });

    await page.goto('/');
    await page.getByPlaceholder('手机号或邮箱').fill('13800000002');
    await page.getByPlaceholder('密码').fill('<REDACTED>');
    await page.getByRole('button', { name: '登录系统' }).click();

    await expect(page.getByRole('button', { name: '看板', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^审批/ })).toBeVisible();
    await expect(page.getByRole('button', { name: '报表', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '用户中心', exact: true })).toBeVisible();
  });

  test('系统管理员即使权限列表为空也拥有全部菜单', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('erp.accessToken', 'test-token'));
    await page.route('**/api/auth/me', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: '00000000-0000-4000-8000-000000000001',
        email: 'admin@erp.local',
        phone: '13800000001',
        displayName: '系统管理员',
        role: 'admin',
        active: true,
        mfaEnabled: false,
        permissions: []
      })
    }));

    await page.goto('/');
    await expect(page.getByRole('button', { name: '看板', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^审批/ })).toBeVisible();
    await expect(page.getByRole('button', { name: '报表', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '用户中心', exact: true })).toBeVisible();
  });
});
