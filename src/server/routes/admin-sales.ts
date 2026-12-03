import { zValidator } from '@hono/zod-validator'
import { and, asc, desc, eq, gte, ilike, lte, or, sql, type SQL } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../../db'
import { discountCodes, giftCards, orderEvents, orders, shippingZones } from '../../db/schema'
import { discountInput, ORDER_STATUSES, shippingZoneInput } from '../../shared/schemas'
import type { AdminUser } from '../auth/session'
import { activateGiftCard, adjustGiftCard, generateGiftCardCode } from '../services/giftcards'
import { setOrderStatus } from '../services/orders'
import { emitAdminEvent } from '../services/events'

type Env = { Variables: { admin: AdminUser } }

const orderList = z.object({
  q: z.string().optional(),
  status: z.enum([...ORDER_STATUSES, 'aktive', 'all']).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
})

export const adminSalesRoutes = new Hono<Env>()
  // ── Orders ──
  .get('/orders', zValidator('query', orderList), async (c) => {
    const q = c.req.valid('query')
    const where: SQL[] = []
    if (q.status === 'aktive') where.push(sql`${orders.status} in ('e_re','konfirmuar','ne_pergatitje','derguar')`)
    else if (q.status && q.status !== 'all') where.push(eq(orders.status, q.status))
    if (q.q) {
      const t = `%${q.q.trim()}%`
      where.push(or(ilike(orders.number, t), ilike(orders.customerName, t), ilike(orders.phone, t), ilike(orders.city, t))!)
    }
    if (q.from) where.push(gte(orders.createdAt, new Date(q.from)))
    if (q.to) where.push(lte(orders.createdAt, new Date(`${q.to}T23:59:59`)))
    const w = where.length ? and(...where) : undefined
    const [rows, [count], counts] = await Promise.all([
      db
        .select({
          id: orders.id,
          number: orders.number,
          status: orders.status,
          paymentStatus: orders.paymentStatus,
          customerName: orders.customerName,
          phone: orders.phone,
          city: orders.city,
          country: orders.country,
          total: orders.total,
          createdAt: orders.createdAt,
          itemCount: sql<number>`(select coalesce(sum(quantity),0)::int from order_items where order_id = "orders"."id")`,
        })
        .from(orders)
        .where(w)
        .orderBy(desc(orders.createdAt))
        .limit(q.pageSize)
        .offset((q.page - 1) * q.pageSize),
      db.select({ total: sql<number>`count(*)::int` }).from(orders).where(w),
      db.select({ status: orders.status, n: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status),
    ])
    return c.json({ rows, total: count!.total, counts })
  })
  .get('/orders/:id', async (c) => {
    const o = await db.query.orders.findFirst({
      where: eq(orders.id, Number(c.req.param('id'))),
      with: { items: true, events: { orderBy: (e, { asc }) => asc(e.createdAt) }, zone: true },
    })
    if (!o) return c.json({ error: 'Nuk u gjet' }, 404)
    const cards = await db.select().from(giftCards).where(eq(giftCards.orderId, o.id))
    return c.json({ ...o, giftCards: cards })
  })
  .patch(
    '/orders/:id/status',
    zValidator('json', z.object({ status: z.enum(ORDER_STATUSES), note: z.string().max(500).optional() })),
    async (c) => {
      const { status, note } = c.req.valid('json')
      await setOrderStatus(db, Number(c.req.param('id')), status, note)
      return c.json({ ok: true })
    },
  )
  .post('/orders/:id/notes', zValidator('json', z.object({ note: z.string().trim().min(1).max(1000) })), async (c) => {
    const id = Number(c.req.param('id'))
    await db.insert(orderEvents).values({ orderId: id, note: c.req.valid('json').note, isInternal: true })
    emitAdminEvent({ type: 'order-updated', id })
    return c.json({ ok: true })
  })
  .patch(
    '/orders/:id/payment',
    zValidator('json', z.object({ paymentStatus: z.enum(['pa_paguar', 'paguar', 'rimbursuar']) })),
    async (c) => {
      const id = Number(c.req.param('id'))
      await db.update(orders).set(c.req.valid('json')).where(eq(orders.id, id))
      emitAdminEvent({ type: 'order-updated', id })
      return c.json({ ok: true })
    },
  )

  // ── Gift cards ──
  .get('/gift-cards', zValidator('query', z.object({ q: z.string().optional() })), async (c) => {
    const { q } = c.req.valid('query')
    const rows = await db
      .select({
        id: giftCards.id,
        code: giftCards.code,
        amount: giftCards.amount,
        balance: giftCards.balance,
        status: giftCards.status,
        recipientName: giftCards.recipientName,
        message: giftCards.message,
        createdAt: giftCards.createdAt,
        activatedAt: giftCards.activatedAt,
        orderId: giftCards.orderId,
        orderNumber: orders.number,
        buyer: orders.customerName,
      })
      .from(giftCards)
      .leftJoin(orders, eq(orders.id, giftCards.orderId))
      .where(q ? or(ilike(giftCards.code, `%${q}%`), ilike(giftCards.recipientName, `%${q}%`), ilike(orders.number, `%${q}%`)) : undefined)
      .orderBy(desc(giftCards.createdAt))
      .limit(300)
    return c.json(rows)
  })
  .get('/gift-cards/:id', async (c) => {
    const g = await db.query.giftCards.findFirst({
      where: eq(giftCards.id, Number(c.req.param('id'))),
      with: { ledger: { orderBy: (l, { desc }) => desc(l.createdAt) }, order: true },
    })
    return g ? c.json(g) : c.json({ error: 'Nuk u gjet' }, 404)
  })
  .post(
    '/gift-cards',
    zValidator('json', z.object({ amount: z.number().int().min(100), recipientName: z.string().max(80).optional(), note: z.string().max(200).optional() })),
    async (c) => {
      const i = c.req.valid('json')
      const card = await db.transaction(async (tx) => {
        const [g] = await tx
          .insert(giftCards)
          .values({ code: generateGiftCardCode(), amount: i.amount, balance: i.amount, recipientName: i.recipientName || null })
          .returning()
        return activateGiftCard(tx, g!.id)
      })
      return c.json(card)
    },
  )
  .post('/gift-cards/:id/activate', async (c) => {
    const g = await db.transaction((tx) => activateGiftCard(tx, Number(c.req.param('id'))))
    return c.json(g)
  })
  .post('/gift-cards/:id/void', async (c) => {
    await db.update(giftCards).set({ status: 'void' }).where(eq(giftCards.id, Number(c.req.param('id'))))
    return c.json({ ok: true })
  })
  .post(
    '/gift-cards/:id/adjust',
    zValidator('json', z.object({ delta: z.number().int(), note: z.string().trim().min(1).max(200) })),
    async (c) => {
      const { delta, note } = c.req.valid('json')
      const g = await db.transaction((tx) => adjustGiftCard(tx, Number(c.req.param('id')), delta, note))
      return c.json(g)
    },
  )

  // ── Discount codes ──
  .get('/discounts', async (c) => c.json(await db.select().from(discountCodes).orderBy(desc(discountCodes.createdAt))))
  .post('/discounts', zValidator('json', discountInput), async (c) => {
    const i = c.req.valid('json')
    const [exists] = await db.select({ id: discountCodes.id }).from(discountCodes).where(eq(discountCodes.code, i.code))
    if (exists) return c.json({ error: 'Ky kod ekziston' }, 409)
    const [row] = await db
      .insert(discountCodes)
      .values({ ...i, startsAt: i.startsAt ? new Date(i.startsAt) : null, endsAt: i.endsAt ? new Date(i.endsAt) : null })
      .returning()
    return c.json(row)
  })
  .put('/discounts/:id', zValidator('json', discountInput), async (c) => {
    const i = c.req.valid('json')
    const [row] = await db
      .update(discountCodes)
      .set({ ...i, startsAt: i.startsAt ? new Date(i.startsAt) : null, endsAt: i.endsAt ? new Date(i.endsAt) : null })
      .where(eq(discountCodes.id, Number(c.req.param('id'))))
      .returning()
    return c.json(row)
  })
  .delete('/discounts/:id', async (c) => {
    await db.delete(discountCodes).where(eq(discountCodes.id, Number(c.req.param('id'))))
    return c.json({ ok: true })
  })

  // ── Shipping zones ──
  .get('/shipping-zones', async (c) =>
    c.json(await db.select().from(shippingZones).orderBy(asc(shippingZones.sort), asc(shippingZones.id))),
  )
  .post('/shipping-zones', zValidator('json', shippingZoneInput), async (c) => {
    const [row] = await db.insert(shippingZones).values(c.req.valid('json')).returning()
    return c.json(row)
  })
  .put('/shipping-zones/:id', zValidator('json', shippingZoneInput), async (c) => {
    const [row] = await db
      .update(shippingZones)
      .set(c.req.valid('json'))
      .where(eq(shippingZones.id, Number(c.req.param('id'))))
      .returning()
    return c.json(row)
  })
  .delete('/shipping-zones/:id', async (c) => {
    const id = Number(c.req.param('id'))
    const [used] = await db.select({ id: orders.id }).from(orders).where(eq(orders.shippingZoneId, id)).limit(1)
    if (used) await db.update(shippingZones).set({ isActive: false }).where(eq(shippingZones.id, id))
    else await db.delete(shippingZones).where(eq(shippingZones.id, id))
    return c.json({ ok: true })
  })
