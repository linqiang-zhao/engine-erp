export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  MFA_REQUIRED: 'MFA_REQUIRED',
  MFA_INVALID: 'MFA_INVALID',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  PASSWORD_INVALID: 'PASSWORD_INVALID',
  EMAIL_EXISTS: 'EMAIL_EXISTS',
  NOT_FOUND: 'NOT_FOUND',
  VERSION_CONFLICT: 'VERSION_CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  REMOTE_CHECK_FAILED: 'REMOTE_CHECK_FAILED',
  BACKUP_FAILED: 'BACKUP_FAILED',
  INTERNAL_ERROR: 'INTERNAL_ERROR'
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: '请求参数不合法',
  UNAUTHORIZED: '登录状态已失效，请重新登录',
  FORBIDDEN: '没有执行此操作的权限',
  TOKEN_EXPIRED: '会话已过期，请重新登录',
  MFA_REQUIRED: '需要完成多因素验证',
  MFA_INVALID: '验证码不正确',
  ACCOUNT_LOCKED: '账号已锁定，请稍后再试',
  ACCOUNT_DISABLED: '账号已停用，请联系管理员',
  PASSWORD_INVALID: '当前密码不正确',
  EMAIL_EXISTS: '该邮箱或手机号已注册',
  NOT_FOUND: '请求的资源不存在',
  VERSION_CONFLICT: '数据已被其他人修改，请刷新后重试',
  RATE_LIMITED: '请求过于频繁，请稍后再试',
  REMOTE_CHECK_FAILED: '远程访问安全检查未通过',
  BACKUP_FAILED: '备份执行失败',
  INTERNAL_ERROR: '服务暂时不可用，请稍后重试'
};

export interface ApiErrorPayload {
  code: ErrorCode;
  message: string;
  details?: unknown;
}

export function createApiError(code: ErrorCode, details?: unknown): ApiErrorPayload {
  return { code, message: ERROR_MESSAGES[code], details };
}
