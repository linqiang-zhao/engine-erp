export type ToastKind = 'success' | 'error' | 'info';

export interface ToastEvent {
  id: number;
  message: string;
  kind: ToastKind;
}

type ToastListener = (event: ToastEvent) => void;

const listeners = new Set<ToastListener>();
let nextToastId = 1;

export function showToast(message: string, kind: ToastKind = 'info'): void {
  const event: ToastEvent = { id: nextToastId++, message, kind };
  listeners.forEach((listener) => listener(event));
}

export function subscribeToast(listener: ToastListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
