export interface QueuedWrite {
  id: string;
  path: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  createdAt: number;
}

const QUEUE_KEY = 'erp.offlineQueue';

export function enqueueWrite(command: Omit<QueuedWrite, 'id' | 'createdAt'>): QueuedWrite {
  const item: QueuedWrite = {
    ...command,
    id: crypto.randomUUID(),
    createdAt: Date.now()
  };
  const queue = readQueue();
  queue.push(item);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  return item;
}

export function readQueue(): QueuedWrite[] {
  const raw = localStorage.getItem(QUEUE_KEY);
  if (!raw) return [];
  return JSON.parse(raw) as QueuedWrite[];
}

export function removeQueuedWrite(id: string): void {
  const queue = readQueue().filter((item) => item.id !== id);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}
