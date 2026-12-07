# 架构决策

## 分层

```text
Electron Desktop / Mobile PWA
        ↓ HTTPS API
NestJS Server (校验 / 权限 / 事务 / 审计 / 聚合)
        ↓
PostgreSQL + StorageProvider + Backup + Health + Tunnel
```

所有客户端共享同一份服务器数据库。客户端隐藏按钮不作为安全边界，权限由服务端守卫和角色权限映射判定。

## 共享契约

`packages/shared` 集中定义 Zod Schema、TypeScript 类型、权限常量、错误码和 `ApiClient`。服务端对来自客户端的数据二次校验，不信任客户端输入。

`packages/db` 使用 Drizzle ORM 管理 PostgreSQL Schema 与迁移。业务表统一包含 `project_id`、`version`、`created_by`、`created_at`、`updated_at`，写操作使用乐观锁。

## 主机模式

桌面端主进程通过 IPC 暴露主机控制能力：服务启停、模式切换向导、备份列表、健康检查、隧道配置。主进程只编排本机进程与 API 调用，不绕过服务器接口直接修改业务数据。

模式切换向导固定顺序：停止服务 → 全量备份 → 数据迁移校验 → 切换 → 回滚点。远程访问默认关闭，必须完成安全检查清单后开启。

## 报表查询

报表在服务端使用 SQL 聚合与复合索引完成，视图 `report_daily_stats` 合并任务与审批的按日统计。查询复杂度目标为 `O(log n + k)`，其中 `k` 为命中行数；禁止 N+1 查询和无边界全表拉取。

## UI 参考

界面参考用户提供的“后台UI设计”截图：三栏驾驶舱布局、固定左侧导航、欢迎横幅、KPI 卡、快捷入口、图表卡片、右侧信息栏与胶囊筛选。移动端保留同一视觉语言，改为单列卡片与底部导航。
