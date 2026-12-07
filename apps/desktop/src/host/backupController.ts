const API_BASE = process.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

export async function runBackup(token: string) {
  const response = await fetch(`${API_BASE}/backup/run`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  if (!response.ok) throw new Error('备份失败');
  return (await response.json()) as { id: string; fileName: string; createdAt: string };
}

export async function listBackups(token: string) {
  const response = await fetch(`${API_BASE}/backup`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) throw new Error('读取备份列表失败');
  return (await response.json()) as Array<{
    id: string;
    fileName: string;
    sizeBytes: number;
    createdAt: string;
  }>;
}
