# API 契约

基础路径：`/api`。所有业务接口返回 JSON，错误响应统一为 `{ code, message, details? }`。

## 认证

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/auth/register` | 注册访客账号，默认角色 `viewer`，注册成功直接签发令牌 |
| POST | `/auth/login` | 手机号或邮箱密码登录；启用 MFA 时返回 `{ mfaRequired, challengeToken }` |
| POST | `/auth/mfa/verify` | 使用 6 位 TOTP 验证码完成登录 |
| POST | `/auth/refresh` | 使用 refreshToken 换新令牌 |
| GET | `/auth/me` | 获取当前会话用户及其动态权限列表 |
| POST | `/auth/mfa/setup` | 生成 TOTP 密钥与 otpauth URI |
| POST | `/auth/mfa/enable` | 验证码确认后启用 MFA |

请求示例：

```json
{ "account": "13800000001", "password": "Admin@123456" }
```

成功响应：

```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "expiresIn": 900,
  "user": { "id": "...", "email": "admin@erp.local", "displayName": "系统管理员", "role": "admin", "mfaEnabled": false }
}
```

## 业务接口

| 模块 | 路径 | 说明 |
| --- | --- | --- |
| 项目 | `GET/POST /projects`、`GET /projects/:id`、`PUT /projects`、`DELETE /projects/:id/:version` | 项目 CRUD，更新使用 `version` 乐观锁 |
| 看板 | `GET /boards`、`GET /boards/tasks`、`POST /boards/tasks`、`PUT /boards/tasks`、`PATCH /boards/tasks/move` | 看板与任务流转 |
| 审批 | `GET/POST /approvals`、`GET /approvals/:id`、`PUT /approvals/decide` | 审批创建、查询、审批操作 |
| 报表 | `GET /reports/summary`、`GET /reports/export` | 聚合统计、筛选与 CSV 导出 |
| 用户 | `GET/POST /users`、`PATCH /users/:id/role` | 用户创建、列表与角色分配；创建参数：`displayName`、`phone`、`email`、`role`，初始密码为 `Erp@123456` |
| RBAC | `GET /roles`、`PUT /roles/:name/permissions`、`GET /permissions/catalog` | 角色权限、菜单/按钮权限目录 |
| 主机 | `GET /tunnel/status`、`GET /tunnel/config`、`POST /tunnel/toggle` | 主机与远程访问状态 |
| 备份 | `GET /backup`、`POST /backup/run`、`POST /backup/restore`、`DELETE /backup` | 备份与恢复，需 MFA |
| 健康 | `GET /health` | 数据库、磁盘与服务健康检查 |
| 审计 | `GET /audit` | 查询审计日志 |

## 通用查询参数

- `projectId`：UUID，限定项目范围。
- `page` / `pageSize`：分页，默认 `1 / 20`，最大 200。
- `from` / `to`：ISO 日期，用于报表与审计过滤。
- `status`：业务状态枚举，见 `packages/shared/src/contracts`。

## 错误码

`VALIDATION_ERROR`、`UNAUTHORIZED`、`FORBIDDEN`、`TOKEN_EXPIRED`、`MFA_REQUIRED`、`MFA_INVALID`、`ACCOUNT_LOCKED`、`EMAIL_EXISTS`、`NOT_FOUND`、`VERSION_CONFLICT`、`RATE_LIMITED`、`REMOTE_CHECK_FAILED`、`BACKUP_FAILED`、`INTERNAL_ERROR`。

`VERSION_CONFLICT` 表示乐观锁冲突，客户端应刷新数据后重试。
