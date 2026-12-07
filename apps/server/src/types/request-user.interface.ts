import type { Role } from '@erp/shared';

export interface RequestUser {
  id: string;
  email: string;
  phone?: string;
  displayName: string;
  role: Role;
  mfaEnabled: boolean;
  mfaVerified: boolean;
  remoteVerified: boolean;
}
