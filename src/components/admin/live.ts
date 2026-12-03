import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { toast } from 'sonner'

type Notice = { id: number; kind: string; title: string; body?: string | null; link?: string | null }

/** Soft two-note chime made with WebAudio (no audio file to ship). */
function chime() {
  try {
    const ctx = new AudioContext()
    const now = ctx.currentTime
    for (const [i, f] of [880, 1318.5].entries()) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, now + i * 0.12)
      g.gain.exponentialRampToValueAtTime(0.18, now + i * 0.12 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.6)
      o.connect(g).connect(ctx.destination)
      o.start(now + i * 0.12)
      o.stop(now + i * 0.12 + 0.65)
    }
    setTimeout(() => void ctx.close(), 1200)
  } catch {
    /* audio blocked until the user interacts with the page */
  }
}

/**
 * Subscribes to the admin SSE stream: new orders/bookings/reviews show a toast, play a chime,
 * raise a browser notification (if allowed) and refresh the affected admin queries.
 */
export function useAdminLive(navigate: (to: string) => void) {
  const qc = useQueryClient()
  useEffect(() => {
    let es: EventSource | null = null
    let retry: ReturnType<typeof setTimeout>
    const connect = () => {
      es = new EventSource('/api/admin/events')
      es.addEventListener('notification', (ev) => {
        const n = JSON.parse((ev as MessageEvent).data) as Notice
        chime()
        toast(n.title, {
          description: n.body ?? undefined,
          action: n.link ? { label: 'Hap', onClick: () => navigate(n.link!) } : undefined,
          duration: 10_000,
        })
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
          const bn = new Notification(n.title, { body: n.body ?? undefined, icon: '/brand/icon-192.png', tag: `ps-${n.id}` })
          bn.onclick = () => {
            window.focus()
            if (n.link) navigate(n.link)
          }
        }
        void qc.invalidateQueries({ queryKey: ['admin'] })
      })
      es.addEventListener('order-updated', () => {
        void qc.invalidateQueries({ queryKey: ['admin', 'orders'] })
        void qc.invalidateQueries({ queryKey: ['admin', 'order'] })
        void qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
      })
      es.onerror = () => {
        es?.close()
        retry = setTimeout(connect, 5000)
      }
    }
    connect()
    return () => {
      clearTimeout(retry)
      es?.close()
    }
  }, [qc, navigate])
}
