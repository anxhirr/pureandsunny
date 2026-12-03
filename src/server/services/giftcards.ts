import { randomInt } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import type { Tx } from '../../db'
import { giftCardLedger, giftCards } from '../../db/schema'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I

export function generateGiftCardCode() {
  const part = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
  return `PSGC-${part()}-${part()}`
}

export async function activateGiftCard(tx: Tx, id: number) {
  const [g] = await tx.select().from(giftCards).where(eq(giftCards.id, id)).for('update')
  if (!g || g.status !== 'pending') return g
  const [u] = await tx
    .update(giftCards)
    .set({ status: 'active', activatedAt: new Date() })
    .where(eq(giftCards.id, id))
    .returning()
  await tx.insert(giftCardLedger).values({ giftCardId: id, delta: g.amount, note: 'Aktivizim' })
  return u
}

export async function adjustGiftCard(tx: Tx, id: number, delta: number, note: string, orderId?: number) {
  const [g] = await tx
    .update(giftCards)
    .set({
      balance: sql`${giftCards.balance} + ${delta}`,
      status: sql`case when ${giftCards.balance} + ${delta} <= 0 then 'depleted'::gift_card_status else case when ${giftCards.status} = 'depleted' then 'active'::gift_card_status else ${giftCards.status} end end`,
    })
    .where(eq(giftCards.id, id))
    .returning()
  await tx.insert(giftCardLedger).values({ giftCardId: id, delta, note, orderId })
  return g
}
