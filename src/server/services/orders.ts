import { and, eq, sql } from 'drizzle-orm'
import type { DB } from '../../db'
import { giftCards, orderEvents, orderItems, orders, products } from '../../db/schema'
import type { CheckoutInput, OrderStatus } from '../../shared/schemas'
import { normalizePhone, phonesMatch } from '../../shared/phone'
import { formatLek } from '../../lib/format'
import { activateGiftCard, adjustGiftCard, generateGiftCardCode } from './giftcards'
import { notifyAdmin } from './notifications'
import { incrementDiscountUse, quoteCart, type Quote } from './pricing'
import { emitAdminEvent } from './events'

export class CheckoutError extends Error {
  constructor(
    message: string,
    public quote?: Quote,
  ) {
    super(message)
  }
}

export function orderNumber(id: number, date = new Date()) {
  return `PS-${String(date.getFullYear()).slice(2)}-${String(id).padStart(5, '0')}`
}

/** Places a guest COD order atomically: re-prices, locks stock, redeems gift card. */
export async function createOrder(db: DB, input: CheckoutInput) {
  let announce: (() => void) | undefined
  const result = await db.transaction(async (tx) => {
    const quote = await quoteCart(tx, input, { lock: true })
    if (!quote.lines.length) throw new CheckoutError('Shporta është bosh')
    if (quote.hasErrors) throw new CheckoutError('Disa produkte në shportë kanë ndryshuar', quote)
    if (quote.merchandise > 0 && !quote.zone) throw new CheckoutError('Nuk dërgojmë ende në këtë zonë', quote)

    const [order] = await tx
      .insert(orders)
      .values({
        number: `TMP-${crypto.randomUUID()}`,
        customerName: input.customerName,
        phone: normalizePhone(input.phone),
        email: input.email || null,
        country: input.country,
        city: input.city,
        address: input.address,
        notes: input.notes || null,
        shippingZoneId: quote.zone?.id ?? null,
        subtotal: quote.subtotal,
        shipping: quote.shipping,
        discount: quote.discount,
        discountCode: quote.discountCode,
        giftCardAmount: quote.giftCardAmount,
        giftCardCode: quote.giftCardAmount > 0 ? quote.giftCard!.code : null,
        giftWrap: quote.giftWrap > 0,
        giftWrapPrice: quote.giftWrap,
        giftMessage: input.giftMessage || null,
        total: quote.total,
      })
      .returning()
    const number = orderNumber(order!.id)
    await tx.update(orders).set({ number }).where(eq(orders.id, order!.id))

    for (const l of quote.lines) {
      let giftCardId: number | null = null
      if (l.kind === 'giftcard') {
        for (let n = 0; n < l.quantity; n++) {
          const [g] = await tx
            .insert(giftCards)
            .values({
              code: generateGiftCardCode(),
              amount: l.unitPrice,
              balance: l.unitPrice,
              orderId: order!.id,
              recipientName: l.giftCard?.recipientName || null,
              message: l.giftCard?.message || null,
            })
            .returning()
          giftCardId ??= g!.id
        }
      } else {
        await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${l.quantity}` })
          .where(and(eq(products.id, l.productId!), eq(products.trackStock, true)))
      }
      await tx.insert(orderItems).values({
        orderId: order!.id,
        productId: l.productId,
        name: l.name,
        image: l.image?.id ?? null,
        unitPrice: l.unitPrice,
        quantity: l.quantity,
        options: l.options,
        giftCardId,
      })
    }

    if (quote.discountCode) await incrementDiscountUse(tx, quote.discountCode)
    if (quote.giftCardAmount > 0 && quote.giftCard) {
      const [g] = await tx.select().from(giftCards).where(eq(giftCards.code, quote.giftCard.code))
      await adjustGiftCard(tx, g!.id, -quote.giftCardAmount, `Përdorur në ${number}`, order!.id)
    }
    await tx.insert(orderEvents).values({ orderId: order!.id, status: 'e_re', note: 'Porosia u krijua' })
    announce = await notifyAdmin(tx, {
      type: 'order',
      title: `Porosi e re ${number}`,
      body: `${input.customerName} · ${formatLek(quote.total)} · ${input.city}`,
      link: `/admin/porosite/${order!.id}`,
    })
    return { number, total: quote.total }
  })
  announce?.()
  return result
}

const RESTOCK_FROM: OrderStatus[] = ['e_re', 'konfirmuar', 'ne_pergatitje', 'derguar', 'dorezuar']

/** Changes status with side effects: restock + refund gift card on cancel/return,
 *  mark paid + activate purchased gift cards on delivery. */
export async function setOrderStatus(db: DB, id: number, status: OrderStatus, note?: string) {
  await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, id)).for('update')
    if (!o) throw new Error('Porosia nuk u gjet')
    if (o.status === status) return

    const cancelling = (status === 'anulluar' || status === 'kthyer') && RESTOCK_FROM.includes(o.status)
    if (cancelling) {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id))
      for (const it of items) {
        if (it.productId)
          await tx
            .update(products)
            .set({ stock: sql`${products.stock} + ${it.quantity}` })
            .where(and(eq(products.id, it.productId), eq(products.trackStock, true)))
      }
      if (o.giftCardAmount > 0 && o.giftCardCode) {
        const [g] = await tx.select().from(giftCards).where(eq(giftCards.code, o.giftCardCode))
        if (g) await adjustGiftCard(tx, g.id, o.giftCardAmount, `Rikthim nga ${o.number}`, id)
      }
      await tx.update(giftCards).set({ status: 'void' }).where(and(eq(giftCards.orderId, id), eq(giftCards.status, 'pending')))
    }
    if (status === 'dorezuar') {
      await tx.update(orders).set({ paymentStatus: 'paguar' }).where(eq(orders.id, id))
      const pending = await tx
        .select()
        .from(giftCards)
        .where(and(eq(giftCards.orderId, id), eq(giftCards.status, 'pending')))
      for (const g of pending) await activateGiftCard(tx, g.id)
    }
    await tx.update(orders).set({ status }).where(eq(orders.id, id))
    await tx.insert(orderEvents).values({ orderId: id, status, note: note || null })
  })
  emitAdminEvent({ type: 'order-updated', id })
}

/** Public tracking: order number + phone must match. */
export async function trackOrder(db: DB, number: string, phone: string) {
  const o = await db.query.orders.findFirst({
    where: eq(orders.number, number.trim().toUpperCase()),
    with: {
      items: true,
      events: { where: eq(orderEvents.isInternal, false), orderBy: (e, { asc }) => asc(e.createdAt) },
    },
  })
  if (!o || !phonesMatch(o.phone, phone)) return null
  const cards = await db
    .select({ code: giftCards.code, amount: giftCards.amount, balance: giftCards.balance, status: giftCards.status, recipientName: giftCards.recipientName })
    .from(giftCards)
    .where(eq(giftCards.orderId, o.id))
  return {
    number: o.number,
    status: o.status,
    createdAt: o.createdAt,
    customerName: o.customerName,
    city: o.city,
    address: o.address,
    subtotal: o.subtotal,
    shipping: o.shipping,
    discount: o.discount,
    giftWrapPrice: o.giftWrapPrice,
    giftCardAmount: o.giftCardAmount,
    total: o.total,
    items: o.items.map((i) => ({ name: i.name, image: i.image, unitPrice: i.unitPrice, quantity: i.quantity, options: i.options })),
    events: o.events.map((e) => ({ status: e.status, note: e.note, createdAt: e.createdAt })),
    // Codes are only revealed once the card is paid for and active.
    giftCards: cards.map((c) => ({ ...c, code: c.status === 'pending' || c.status === 'void' ? null : c.code })),
  }
}
