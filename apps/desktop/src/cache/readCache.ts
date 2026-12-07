interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const PREFIX = 'erp.cache.';

export function writeReadCache<T>(key: string, value: T, ttlMs = 5 * 60 * 1000): void {
  const entry: CacheEntry<T> = { value, expiresAt: Date.now() + ttlMs };
  localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(entry));
}

export function readReadCache<T>(key: string): T | null {
  const raw = localStorage.getItem(`${PREFIX}${key}`);
  if (!raw) return null;
  const entry = JSON.parse(raw) as CacheEntry<T>;
  if (entry.expiresAt < Date.now()) {
    localStorage.removeItem(`${PREFIX}${key}`);
    return null;
  }
  return entry.value;
}

export function clearReadCache(key?: string): void {
  if (!key) {
    Object.keys(localStorage)
      .filter((item) => item.startsWith(PREFIX))
      .forEach((item) => localStorage.removeItem(item));
    return;
  }
  localStorage.removeItem(`${PREFIX}${key}`);
}
