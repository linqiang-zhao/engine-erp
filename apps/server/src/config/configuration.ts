export interface AppConfiguration {
  port: number;
  apiPrefix: string;
  corsOrigins: string[];
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessTtl: string;
    refreshTtl: string;
  };
  security: {
    loginMaxAttempts: number;
    loginLockMinutes: number;
    rateLimitTtl: number;
    rateLimitMax: number;
    remoteAccessEnabled: boolean;
  };
  storage: {
    dir: string;
    maxUploadMb: number;
  };
  backup: {
    dir: string;
    cron: string;
  };
}

function numberFromEnv(key: string, fallback: number): number {
  const value = Number(process.env[key]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export default function configuration(): AppConfiguration {
  return {
    port: numberFromEnv('SERVER_PORT', 3000),
    apiPrefix: process.env.API_PREFIX ?? '/api',
    corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    jwt: {
      accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me',
      refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me',
      accessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
      refreshTtl: process.env.JWT_REFRESH_TTL ?? '7d'
    },
    security: {
      loginMaxAttempts: numberFromEnv('LOGIN_MAX_ATTEMPTS', 5),
      loginLockMinutes: numberFromEnv('LOGIN_LOCK_MINUTES', 15),
      rateLimitTtl: numberFromEnv('RATE_LIMIT_TTL', 60) * 1000,
      rateLimitMax: numberFromEnv('RATE_LIMIT_MAX', 120),
      remoteAccessEnabled: process.env.REMOTE_ACCESS_ENABLED === 'true'
    },
    storage: {
      dir: process.env.STORAGE_DIR ?? './apps/server/uploads',
      maxUploadMb: numberFromEnv('MAX_UPLOAD_MB', 10)
    },
    backup: {
      dir: process.env.BACKUP_DIR ?? './backups',
      cron: process.env.BACKUP_CRON ?? '0 2 * * *'
    }
  };
}
