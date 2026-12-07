import { contextBridge, ipcRenderer } from 'electron';
import type { ModeSwitchRequest } from '@erp/shared';

const api = {
  hostStatus: () => ipcRenderer.invoke('host:status'),
  startServer: () => ipcRenderer.invoke('host:start-server'),
  stopServer: () => ipcRenderer.invoke('host:stop-server'),
  switchMode: (request: ModeSwitchRequest) => ipcRenderer.invoke('host:switch-mode', request),
  runBackup: (token: string) => ipcRenderer.invoke('host:backup', token),
  listBackups: (token: string) => ipcRenderer.invoke('host:backups', token),
  checkHealth: () => ipcRenderer.invoke('host:health'),
  getTunnelConfig: (token: string) => ipcRenderer.invoke('host:tunnel-config', token),
  toggleTunnel: (token: string, enabled: boolean) =>
    ipcRenderer.invoke('host:tunnel-toggle', token, enabled)
};

contextBridge.exposeInMainWorld('electronAPI', api);
