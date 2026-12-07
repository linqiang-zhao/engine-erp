import { spawn, type ChildProcess } from 'node:child_process';

let serverProcess: ChildProcess | null = null;

export function startServerProcess(): { started: boolean; pid?: number } {
  if (serverProcess) return { started: true, pid: serverProcess.pid };

  serverProcess = spawn('pnpm', ['--filter', '@erp/server', 'start'], {
    cwd: process.cwd(),
    detached: true,
    stdio: 'ignore',
    shell: process.platform === 'win32'
  });
  serverProcess.on('exit', () => {
    serverProcess = null;
  });

  return { started: true, pid: serverProcess.pid };
}

export function stopServerProcess(): { stopped: boolean } {
  if (!serverProcess?.pid) return { stopped: true };
  try {
    process.kill(-serverProcess.pid, 'SIGTERM');
  } catch (error) {
    console.error('停止服务进程失败', error);
  }
  serverProcess = null;
  return { stopped: true };
}

export function serverProcessStatus(): 'running' | 'stopped' {
  return serverProcess?.pid ? 'running' : 'stopped';
}
