import { ApiClient } from '@erp/shared';

const ACCESS_TOKEN_KEY = 'erp.accessToken';
const REFRESH_TOKEN_KEY = 'erp.refreshToken';

export const apiClient = new ApiClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api',
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  onUnauthorized: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.dispatchEvent(new CustomEvent('erp:unauthorized'));
  }
});

export function saveSession(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}
