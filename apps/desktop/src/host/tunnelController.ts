const API_BASE = process.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

export async function getTunnelConfig(token: string) {
  const response = await fetch(`${API_BASE}/tunnel/config`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) throw new Error('读取隧道配置失败');
  return (await response.json()) as {
    enabled: boolean;
    provider: string;
    tokenConfigured: boolean;
    securityCheckPassed: boolean;
  };
}

export async function toggleTunnel(token: string, enabled: boolean) {
  const response = await fetch(`${API_BASE}/tunnel/toggle`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ enabled })
  });
  if (!response.ok) throw new Error('远程访问安全检查未通过');
  return (await response.json()) as { enabled: boolean };
}
