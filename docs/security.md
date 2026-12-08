# 安全边界

## 唯一事实源

- PostgreSQL 是唯一业务主库；桌面客户端与手机 PWA 只能通过 HTTPS API 读写。
- 客户端本地仅允许只读缓存和最小离线写队列，不直连数据库。
- 桌面端内置 SQL 引擎不作为客户端主库使用；本轮仅使用 PostgreSQL。

## 认证与授权

- 密码使用 Argon2id 哈希，登录失败达到阈值后锁定账号。
- 访问令牌使用 JWT，刷新令牌使用单独密钥签发，并将哈希存储于 `sessions` 表。
- RBAC 权限在服务端判定；角色包括 `super_admin`、`admin`、`manager`、`member`、`viewer`。
- `super_admin` 是超级管理员，始终拥有全部权限，不能被降权；默认账号为 `superadmin@erp.local`，密码在 seed 中配置。
- 角色权限存储在 `roles.permissions`，用户中心修改后由服务端守卫立即生效；管理员始终保留全部权限。
- 数据权限范围存储在 `roles.data_scope`（`SELF` / `CURRENT_DEPT` / `DEPT_AND_BELOW` / `ALL`），按用户所属部门过滤项目、看板、审批与报表数据；用户归属部门存储在 `users.department_id`，部门树维护在 `departments` 表。
- 菜单和按钮权限来自统一权限目录，前端仅做展示控制，服务端接口仍独立校验。
- 管理员执行备份恢复、远程访问切换、用户角色变更等敏感操作时要求 MFA。

## 远程访问

- 默认关闭；只有主机模式显示远程访问开关。
- 开启前必须检查：管理员 MFA、JWT、RBAC、限流、审计、CORS 白名单、上传限制、错误脱敏、远程访问总开关。
- 隧道只映射 HTTPS API 网关，绝不暴露数据库端口、管理端口或调试端口。
- 生产环境优先使用 Cloudflare Tunnel + Access 或 Tailscale/ZeroTier，不使用裸 frp/ngrok。

## 数据安全

- 业务表统一包含 `project_id`、`version`、`created_by`、`created_at`、`updated_at`；写操作使用乐观锁。
- 附件进入服务器 `StorageProvider` 目录，客户端只缓存缩略图。
- 备份与恢复在服务器端执行；主机模式切换前必须创建回滚点。
- 日志使用 Pino 并对 `Authorization`、密码、刷新令牌等字段脱敏。
- 全局错误过滤器不返回堆栈与敏感信息。

## 禁止事项

每个客户端独立主库、数据库公网暴露、管理端公网暴露、默认开启穿透、手机端直连 SQL、SQLite 放共享网盘、无备份的主机模式。
