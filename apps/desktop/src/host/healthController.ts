const API_BASE = process.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

export async function checkHealth() {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) throw new Error('健康检查失败');
  return (await response.json()) as {
    status: 'healthy' | 'degraded' | 'down';
    database: boolean;
    diskFreeMb: number;
    checkedAt: string;
  };
}
