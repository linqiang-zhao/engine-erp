import type { ModeSwitchRequest } from '@erp/shared';

declare global {
  interface ElectronApi {
    hostStatus: () => Promise<{ server: 'running' | 'stopped' }>;
    startServer: () => Promise<{ started: boolean; pid?: number }>;
    stopServer: () => Promise<{ stopped: boolean }>;
    switchMode: (request: ModeSwitchRequest) => Promise<{
      steps: Array<{ key: string; label: string; status: string }>;
      mode: 'client' | 'host';
    }>;
    runBackup: (token: string) => Promise<{ id: string; fileName: string; createdAt: string }>;
    listBackups: (token: string) => Promise<Array<{ id: string; fileName: string; sizeBytes: number; createdAt: string }>>;
    checkHealth: () => Promise<{ status: string; database: boolean; diskFreeMb: number; checkedAt: string }>;
    getTunnelConfig: (token: string) => Promise<{ enabled: boolean; provider: string; tokenConfigured: boolean; securityCheckPassed: boolean }>;
    toggleTunnel: (token: string, enabled: boolean) => Promise<{ enabled: boolean }>;
  }

  interface Window {
    electronAPI: ElectronApi;
  }
}

export {};
