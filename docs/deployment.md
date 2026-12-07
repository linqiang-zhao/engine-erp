# 部署说明

## 本地开发

前置条件：Node.js 22+、pnpm 9、Docker（提供 PostgreSQL 16）。

```bash
cp .env.example .env
docker compose up -d postgres
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev:server
pnpm dev:desktop
pnpm dev:pwa
```

默认端口：API `3000`，桌面渲染进程由 Electron Vite 管理，PWA `5173`。

## 数据库迁移

- Schema：`packages/db/src/schema`
- 迁移输出：`packages/db/migrations`
- 生成：`pnpm db:generate`
- 应用：`pnpm db:migrate`
- 种子：`pnpm db:seed`

`0000_striped_captain_marvel.sql` 包含初始表、枚举、复合索引与 `report_daily_stats` 视图。

## 主机模式

主机模式由桌面端 `HostConsolePage` 控制：

1. 停止当前服务。
2. 执行全量备份并校验。
3. 执行数据迁移/校验。
4. 切换模式。
5. 创建回滚点。

运行中禁止直接切换。主机模式启动本机 API 服务并连接 PostgreSQL；客户端模式不启动主数据库。

## 远程访问

1. 在 `.env` 设置 `REMOTE_ACCESS_ENABLED=true` 与 `TUNNEL_TOKEN`。
2. 管理员启用 MFA。
3. 在主机控制台通过安全检查。
4. 只映射 HTTPS API 网关，不暴露数据库或管理端口。

推荐 Cloudflare Tunnel + Access、Tailscale 或 ZeroTier。演示环境可使用临时隧道，生产禁止裸 frp/ngrok。

## 构建与验收

```bash
pnpm typecheck
pnpm build
pnpm test
pnpm test:e2e
```

详见 `scripts/acceptance.sh`。
