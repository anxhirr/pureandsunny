/** In-process event bus for live admin updates (single Bun process). */
export type AdminEvent =
  | { type: 'notification'; id: number; kind: string; title: string; body?: string | null; link?: string | null }
  | { type: 'order-updated'; id: number }

type Listener = (e: AdminEvent) => void
const g = globalThis as unknown as { __adminListeners?: Set<Listener> }
const listeners = (g.__adminListeners ??= new Set<Listener>())

export function onAdminEvent(fn: Listener) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export function emitAdminEvent(e: AdminEvent) {
  for (const fn of listeners) {
    try {
      fn(e)
    } catch {
      /* a broken stream must not affect the others */
    }
  }
}
