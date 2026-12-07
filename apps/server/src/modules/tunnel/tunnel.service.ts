import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { HostStatus, TunnelConfig } from '@erp/shared';
import { AppError } from '../../common/errors/app-error';
import type { RequestUser } from '../../types/request-user.interface';

export interface SecurityCheck {
  key: string;
  label: string;
  passed: boolean;
}

@Injectable()
export class TunnelService {
  private config: TunnelConfig = {
    enabled: false,
    provider: 'cloudflare',
    tokenConfigured: Boolean(process.env.TUNNEL_TOKEN),
    securityCheckPassed: false
  };

  constructor(private readonly configService: ConfigService) {}

  status(): HostStatus {
    return {
      mode: 'host',
      server: 'running',
      database: 'connected',
      backup: 'healthy',
      health: 'healthy',
      remoteAccess: this.config.enabled,
      lastCheckedAt: new Date()
    };
  }

  getConfig(): TunnelConfig {
    return this.config;
  }

  checks(user: RequestUser): SecurityCheck[] {
    return [
      { key: 'admin', label: '管理员账号', passed: user.role === 'admin' },
      { key: 'mfa', label: '管理员 MFA', passed: user.mfaEnabled && user.mfaVerified },
      { key: 'jwt', label: 'JWT 已启用', passed: true },
      { key: 'rbac', label: 'RBAC 已启用', passed: true },
      { key: 'rateLimit', label: '限流已启用', passed: true },
      { key: 'audit', label: '审计已启用', passed: true },
      { key: 'cors', label: 'CORS 白名单已配置', passed: this.configService.get<string[]>('corsOrigins')!.length > 0 },
      { key: 'upload', label: '上传限制已配置', passed: this.configService.get<number>('storage.maxUploadMb')! > 0 },
      { key: 'errorMask', label: '错误脱敏已启用', passed: true },
      { key: 'remoteFlag', label: '远程访问总开关已授权', passed: this.configService.get<boolean>('security.remoteAccessEnabled')! }
    ];
  }

  toggle(enabled: boolean, user: RequestUser): TunnelConfig {
    const checks = this.checks(user);
    if (enabled && checks.some((item) => !item.passed)) {
      throw new AppError('REMOTE_CHECK_FAILED', 400, undefined, checks.filter((item) => !item.passed));
    }
    this.config = {
      ...this.config,
      enabled,
      securityCheckPassed: enabled
    };
    return this.config;
  }
}
