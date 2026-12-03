import { zValidator } from '@hono/zod-validator'
import { and, asc, desc, eq, gte, isNull, sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { streamSSE } from 'hono/streaming'
import { z } from 'zod'
import { db } from '../../db'
import {
  adminNotifications,
  adminSessions,
  adminUsers,
  orders,
  pages,
  products,
  reviews,
  workshopBookings,
  workshops,
} from '../../db/schema'
import { loginInput, pageInput, workshopInput } from '../../shared/schemas'
import { siteSettingsSchema } from '../../shared/settings'
import { slugify } from '../../lib/slug'
import {
  clientIp,
  createSession,
  destroySession,
  getAdmin,
  rateLimit,
  requireAdmin,
  type AdminUser,
} from '../auth/session'
import { onAdminEvent } from '../services/events'
import { getSettings, saveSettings } from '../services/settings'
import { adminCatalogRoutes } from './admin-catalog'
import { adminSalesRoutes } from './admin-sales'

type Env = { Variables: { admin: AdminUser } }

const authRoutes = new Hono()
  .post('/login', zValidator('json', loginInput), async (c) => {
    if (!rateLimit(`login:${clientIp(c)}`, 8, 15 * 60_000))
      return c.json({ error: 'Shumë tentativa. Provoni pas 15 minutash.' }, 429)
    const { email, password } = c.req.valid('json')
    const [u] = await db.select().from(adminUsers).where(eq(adminUsers.email, email.toLowerCase()))
    // Always verify against something so timing doesn't reveal which emails exist.
    const ok = await Bun.password.verify(password, u?.passwordHash ?? '$argon2id$v=19$m=65536,t=2,p=1$c29tZXNhbHQ$aW52YWxpZGhhc2hpbnZhbGlkaGFzaA')
    if (!u || !ok) return c.json({ error: 'Email ose fjalëkalim i gabuar' }, 401)
    await createSession(c, u.id)
    return c.json({ id: u.id, email: u.email, name: u.name })
  })
  .post('/logout', async (c) => {
    await destroySession(c)
    return c.json({ ok: true })
  })
  .get('/me', async (c) => {
    const a = await getAdmin(c)
    return a ? c.json(a) : c.json({ error: 'Jo i identifikuar' }, 401)
  })

const seatsTaken = sql<number>`coalesce((select sum(seats)::int from ${workshopBookings}
  where workshop_id = "workshops"."id" and status <> 'anulluar'), 0)`

const protectedRoutes = new Hono<Env>()
  .use(requireAdmin)
  // ── Dashboard ──
  .get('/dashboard', async (c) => {
    const live = sql`${orders.status} not in ('anulluar','kthyer')`
    const [[today], [week], [month], pending, lowStock, upcoming, pendingReviews, daily] = await Promise.all([
      db
        .select({ n: sql<number>`count(*)::int`, revenue: sql<number>`coalesce(sum(total),0)::int` })
        .from(orders)
        .where(and(gte(orders.createdAt, sql`date_trunc('day', now())`), live)),
      db
        .select({ n: sql<number>`count(*)::int`, revenue: sql<number>`coalesce(sum(total),0)::int` })
        .from(orders)
        .where(and(gte(orders.createdAt, sql`now() - interval '7 days'`), live)),
      db
        .select({ n: sql<number>`count(*)::int`, revenue: sql<number>`coalesce(sum(total),0)::int` })
        .from(orders)
        .where(and(gte(orders.createdAt, sql`now() - interval '30 days'`), live)),
      db
        .select({ id: orders.id, number: orders.number, customerName: orders.customerName, total: orders.total, status: orders.status, createdAt: orders.createdAt, city: orders.city })
        .from(orders)
        .where(sql`${orders.status} in ('e_re','konfirmuar','ne_pergatitje')`)
        .orderBy(asc(orders.createdAt))
        .limit(8),
      db
        .select({ id: products.id, name: products.name, stock: products.stock })
        .from(products)
        .where(and(eq(products.status, 'active'), eq(products.trackStock, true), sql`${products.stock} <= 3`))
        .orderBy(asc(products.stock))
        .limit(8),
      db
        .select({ id: workshops.id, title: workshops.title, startsAt: workshops.startsAt, capacity: workshops.capacity, taken: seatsTaken })
        .from(workshops)
        .where(and(eq(workshops.status, 'published'), gte(workshops.startsAt, new Date())))
        .orderBy(asc(workshops.startsAt))
        .limit(4),
      db.select({ n: sql<number>`count(*)::int` }).from(reviews).where(eq(reviews.status, 'pending')),
      db.execute<{ day: string; revenue: number; n: number }>(sql`
        select to_char(d, 'YYYY-MM-DD') as day,
          coalesce(sum(o.total) filter (where o.status not in ('anulluar','kthyer')), 0)::int as revenue,
          count(o.id) filter (where o.status not in ('anulluar','kthyer'))::int as n
        from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') d
        left join ${orders} o on date_trunc('day', o.created_at) = d
        group by d order by d`),
    ])
    return c.json({
      today,
      week,
      month,
      pending,
      lowStock,
      upcoming,
      pendingReviews: pendingReviews[0]?.n ?? 0,
      daily: [...daily],
    })
  })

  // ── Notifications + live events ──
  .get('/notifications', async (c) => {
    const [rows, [unread]] = await Promise.all([
      db.select().from(adminNotifications).orderBy(desc(adminNotifications.createdAt)).limit(30),
      db.select({ n: sql<number>`count(*)::int` }).from(adminNotifications).where(isNull(adminNotifications.readAt)),
    ])
    return c.json({ rows, unread: unread!.n })
  })
  .post('/notifications/read-all', async (c) => {
    await db.update(adminNotifications).set({ readAt: new Date() }).where(isNull(adminNotifications.readAt))
    return c.json({ ok: true })
  })
  .post('/notifications/:id/read', async (c) => {
    await db.update(adminNotifications).set({ readAt: new Date() }).where(eq(adminNotifications.id, Number(c.req.param('id'))))
    return c.json({ ok: true })
  })
  .get('/events', (c) =>
    streamSSE(c, async (stream) => {
      let closed = false
      const off = onAdminEvent((e) => {
        if (!closed) void stream.writeSSE({ event: e.type, data: JSON.stringify(e) })
      })
      stream.onAbort(() => {
        closed = true
        off()
      })
      await stream.writeSSE({ event: 'ready', data: '{}' })
      while (!closed) {
        await stream.sleep(25_000)
        if (!closed) await stream.writeSSE({ event: 'ping', data: '{}' })
      }
    }),
  )

  // ── Workshops ──
  .get('/workshops', async (c) => {
    const rows = await db
      .select({
        id: workshops.id,
        slug: workshops.slug,
        title: workshops.title,
        startsAt: workshops.startsAt,
        price: workshops.price,
        capacity: workshops.capacity,
        status: workshops.status,
        image: workshops.image,
        taken: seatsTaken,
        newBookings: sql<number>`(select count(*)::int from ${workshopBookings} where workshop_id = "workshops"."id" and status = 'e_re')`,
      })
      .from(workshops)
      .orderBy(desc(workshops.startsAt))
    return c.json(rows)
  })
  .get('/workshops/:id', async (c) => {
    const w = await db.query.workshops.findFirst({
      where: eq(workshops.id, Number(c.req.param('id'))),
      with: { bookings: { orderBy: (b, { desc }) => desc(b.createdAt) } },
    })
    return w ? c.json(w) : c.json({ error: 'Nuk u gjet' }, 404)
  })
  .post('/workshops', zValidator('json', workshopInput), async (c) => {
    const i = c.req.valid('json')
    const [row] = await db
      .insert(workshops)
      .values({ ...i, slug: `${slugify(i.slug || i.title)}-${Date.now().toString(36).slice(-4)}`, startsAt: new Date(i.startsAt) })
      .returning()
    return c.json(row)
  })
  .put('/workshops/:id', zValidator('json', workshopInput), async (c) => {
    const i = c.req.valid('json')
    const { slug: _slug, ...rest } = i
    const [row] = await db
      .update(workshops)
      .set({ ...rest, startsAt: new Date(i.startsAt) })
      .where(eq(workshops.id, Number(c.req.param('id'))))
      .returning()
    return c.json(row)
  })
  .delete('/workshops/:id', async (c) => {
    await db.delete(workshops).where(eq(workshops.id, Number(c.req.param('id'))))
    return c.json({ ok: true })
  })
  .patch(
    '/bookings/:id',
    zValidator('json', z.object({ status: z.enum(['e_re', 'konfirmuar', 'anulluar']) })),
    async (c) => {
      await db.update(workshopBookings).set(c.req.valid('json')).where(eq(workshopBookings.id, Number(c.req.param('id'))))
      return c.json({ ok: true })
    },
  )

  // ── Reviews ──
  .get('/reviews', zValidator('query', z.object({ status: z.enum(['pending', 'approved', 'rejected', 'all']).default('pending') })), async (c) => {
    const { status } = c.req.valid('query')
    const rows = await db
      .select({
        id: reviews.id,
        name: reviews.name,
        rating: reviews.rating,
        body: reviews.body,
        status: reviews.status,
        createdAt: reviews.createdAt,
        productId: reviews.productId,
        productName: products.name,
        productSlug: products.slug,
      })
      .from(reviews)
      .innerJoin(products, eq(products.id, reviews.productId))
      .where(status === 'all' ? undefined : eq(reviews.status, status))
      .orderBy(desc(reviews.createdAt))
      .limit(200)
    return c.json(rows)
  })
  .patch('/reviews/:id', zValidator('json', z.object({ status: z.enum(['pending', 'approved', 'rejected']) })), async (c) => {
    await db.update(reviews).set(c.req.valid('json')).where(eq(reviews.id, Number(c.req.param('id'))))
    return c.json({ ok: true })
  })
  .delete('/reviews/:id', async (c) => {
    await db.delete(reviews).where(eq(reviews.id, Number(c.req.param('id'))))
    return c.json({ ok: true })
  })

  // ── Pages ──
  .get('/pages', async (c) => c.json(await db.select().from(pages).orderBy(asc(pages.title))))
  .put('/pages/:slug', zValidator('json', pageInput), async (c) => {
    const slug = c.req.param('slug')
    const [row] = await db
      .insert(pages)
      .values({ slug, ...c.req.valid('json') })
      .onConflictDoUpdate({ target: pages.slug, set: c.req.valid('json') })
      .returning()
    return c.json(row)
  })

  // ── Settings ──
  .get('/settings', async (c) => c.json(await getSettings(db)))
  .put('/settings', zValidator('json', siteSettingsSchema), async (c) => c.json(await saveSettings(db, c.req.valid('json'))))

  // ── Admin users ──
  .get('/users', async (c) =>
    c.json(await db.select({ id: adminUsers.id, email: adminUsers.email, name: adminUsers.name, createdAt: adminUsers.createdAt }).from(adminUsers)),
  )
  .post(
    '/users',
    zValidator('json', z.object({ email: z.email(), name: z.string().trim().min(1).max(80), password: z.string().min(10, 'Të paktën 10 karaktere') })),
    async (c) => {
      const i = c.req.valid('json')
      const [exists] = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.email, i.email.toLowerCase()))
      if (exists) return c.json({ error: 'Ky email ekziston' }, 409)
      const [u] = await db
        .insert(adminUsers)
        .values({ email: i.email.toLowerCase(), name: i.name, passwordHash: await Bun.password.hash(i.password) })
        .returning({ id: adminUsers.id })
      return c.json(u)
    },
  )
  .put(
    '/users/me/password',
    zValidator('json', z.object({ current: z.string(), next: z.string().min(10, 'Të paktën 10 karaktere') })),
    async (c) => {
      const me = c.get('admin')
      const [u] = await db.select().from(adminUsers).where(eq(adminUsers.id, me.id))
      if (!u || !(await Bun.password.verify(c.req.valid('json').current, u.passwordHash)))
        return c.json({ error: 'Fjalëkalimi aktual është i gabuar' }, 400)
      await db.update(adminUsers).set({ passwordHash: await Bun.password.hash(c.req.valid('json').next) }).where(eq(adminUsers.id, me.id))
      return c.json({ ok: true })
    },
  )
  .delete('/users/:id', async (c) => {
    const id = Number(c.req.param('id'))
    if (id === c.get('admin').id) return c.json({ error: 'Nuk mund të fshini veten' }, 400)
    await db.delete(adminSessions).where(eq(adminSessions.userId, id))
    await db.delete(adminUsers).where(eq(adminUsers.id, id))
    return c.json({ ok: true })
  })
  .route('/', adminCatalogRoutes)
  .route('/', adminSalesRoutes)

export const adminRoutes = new Hono().route('/', authRoutes).route('/', protectedRoutes)
