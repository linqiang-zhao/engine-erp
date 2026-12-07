import { z } from 'zod';

export const HOST_MODES = ['client', 'host'] as const;

export const hostStatusSchema = z.object({
  mode: z.enum(HOST_MODES),
  server: z.enum(['running', 'stopped', 'unknown']),
  database: z.enum(['connected', 'disconnected', 'unknown']),
  backup: z.enum(['healthy', 'warning', 'unknown']),
  health: z.enum(['healthy', 'degraded', 'down']),
  remoteAccess: z.boolean(),
  lastCheckedAt: z.coerce.date()
});

export type HostStatus = z.infer<typeof hostStatusSchema>;

export const modeSwitchRequestSchema = z.object({
  targetMode: z.enum(HOST_MODES),
  confirmBackup: z.literal(true),
  rollbackPoint: z.string().min(4)
});

export type ModeSwitchRequest = z.infer<typeof modeSwitchRequestSchema>;

export const backupRecordSchema = z.object({
  id: z.string().uuid(),
  fileName: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.coerce.date(),
  status: z.enum(['completed', 'running', 'failed'])
});

export type BackupRecord = z.infer<typeof backupRecordSchema>;

export const healthStatusSchema = z.object({
  status: z.enum(['healthy', 'degraded', 'down']),
  database: z.boolean(),
  diskFreeMb: z.number().int().nonnegative(),
  checkedAt: z.coerce.date()
});

export type HealthStatus = z.infer<typeof healthStatusSchema>;

export const tunnelConfigSchema = z.object({
  enabled: z.boolean().default(false),
  provider: z.enum(['cloudflare', 'tailscale', 'zerotier']).default('cloudflare'),
  tokenConfigured: z.boolean(),
  exposedHost: z.string().optional(),
  securityCheckPassed: z.boolean().default(false)
});

export type TunnelConfig = z.infer<typeof tunnelConfigSchema>;
