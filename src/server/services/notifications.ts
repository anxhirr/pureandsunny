import type { DB, Tx } from '../../db'
import { adminNotifications } from '../../db/schema'
import { emitAdminEvent } from './events'

export async function notifyAdmin(
  db: DB | Tx,
  n: { type: 'order' | 'booking' | 'review' | 'giftcard'; title: string; body?: string; link?: string },
) {
  const [row] = await db.insert(adminNotifications).values(n).returning()
  return () =>
    emitAdminEvent({ type: 'notification', id: row!.id, kind: n.type, title: n.title, body: n.body, link: n.link })
}
