import { join } from 'node:path';
import { app, BrowserWindow, ipcMain } from 'electron';
import type { ModeSwitchRequest } from '@erp/shared';
import { listBackups, runBackup } from '../host/backupController';
import { checkHealth } from '../host/healthController';
import { executeModeSwitch } from '../host/modeWizard';
import { serverProcessStatus, startServerProcess, stopServerProcess } from '../host/processManager';
import { getTunnelConfig, toggleTunnel } from '../host/tunnelController';

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

function registerIpc(): void {
  ipcMain.handle('host:status', () => ({ server: serverProcessStatus() }));

  ipcMain.handle('host:start-server', () => startServerProcess());
  ipcMain.handle('host:stop-server', () => stopServerProcess());

  ipcMain.handle('host:switch-mode', (_event, request: ModeSwitchRequest) => {
    const steps = executeModeSwitch(request);
    if (request.targetMode === 'host') startServerProcess();
    else stopServerProcess();
    return { steps, mode: request.targetMode };
  });

  ipcMain.handle('host:backup', (_event, token: string) => runBackup(token));
  ipcMain.handle('host:backups', (_event, token: string) => listBackups(token));
  ipcMain.handle('host:health', () => checkHealth());
  ipcMain.handle('host:tunnel-config', (_event, token: string) => getTunnelConfig(token));
  ipcMain.handle('host:tunnel-toggle', (_event, token: string, enabled: boolean) =>
    toggleTunnel(token, enabled)
  );
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
    show: false,
    title: '工程项目管理系统',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    void window.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'));
  }

  window.once('ready-to-show', () => window.show());
}

void app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
