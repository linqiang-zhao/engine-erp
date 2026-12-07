# 工程项目管理系统

项目目前刚开始，持续更新中。桌面端优先的工程项目管理系统：所有客户端只通过服务器 API 访问唯一 PostgreSQL 数据库；桌面程序可切换为主机模式，在本机运行 API、数据库、备份、健康检查与远程访问管理。

## 前置条件

- Node.js 22 LTS
- pnpm 9
- Docker（用于本地 PostgreSQL 16）

## 快速开始

```bash
cp .env.example .env
docker compose up -d postgres
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev:server
```

另开终端：

```bash
pnpm dev:desktop
pnpm dev:pwa
```

## 常用命令

- `pnpm typecheck`：全工作区类型检查
- `pnpm test`：单元测试
- `pnpm test:e2e`：Playwright 端到端测试
- `pnpm build`：构建所有包和应用

## 模式说明

- 客户端模式：只启动 UI 与 API Client，不启动主数据库。
- 主机模式：启动本机 API 服务与 PostgreSQL 连接，提供备份、健康检查和远程访问配置入口。
- 远程访问默认关闭，开启前必须通过安全检查与二次确认。

详细设计见 `docs/architecture.md`、`docs/security.md`、`docs/deployment.md`、`docs/api.md`。
