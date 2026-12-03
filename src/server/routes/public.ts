import { zValidator } from '@hono/zod-validator'
import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../../db'
import { categories, mediaAssets, pages, products, reviews, shippingZones, workshopBookings, workshops } from '../../db/schema'
import { bookingInput, checkoutInput, productFilters, quoteInput, reviewInput, trackInput } from '../../shared/schemas'
import { normalizePhone } from '../../shared/phone'
import { clientIp, rateLimit } from '../auth/session'
import { getCategoryTree, getProduct, getProductCards, getProductsByIds, listProducts, searchProducts } from '../services/catalog'
import { CheckoutError, createOrder, trackOrder } from '../services/orders'
import { quoteCart } from '../services/pricing'
import { getSettings } from '../services/settings'
import { notifyAdmin } from '../services/notifications'

const bad = (error: string, extra: Record<string, unknown> = {}) => ({ error, ...extra })

const seatsTaken = sql<number>`coalesce((select sum(seats)::int from ${workshopBookings}
  where workshop_id = "workshops"."id" and status <> 'anulluar'), 0)`

export const publicRoutes = new Hono()
  .get('/site', async (c) => {
    const [settings, tree] = await Promise.all([getSettings(db), getCategoryTree(db)])
    return c.json({ settings, categories: tree })
  })
  .get('/home', async (c) => {
    const [bestsellers, latest, upcoming] = await Promise.all([
      getProductCards(db, { bestsellers: true, limit: 8 }),
      getProductCards(db, { limit: 8 }),
      db
        .select({
          slug: workshops.slug,
          title: workshops.title,
          summary: workshops.summary,
          image: workshops.image,
          startsAt: workshops.startsAt,
          price: workshops.price,
          capacity: workshops.capacity,
          taken: seatsTaken,
        })
        .from(workshops)
        .where(and(eq(workshops.status, 'published'), gte(workshops.startsAt, new Date())))
        .orderBy(asc(workshops.startsAt))
        .limit(3),
    ])
    // Width/height/blur for every image the home page references (settings only store ids).
    const s = await getSettings(db)
    const cats = await db.select({ image: categories.image }).from(categories)
    const ids = [
      s.hero.image,
      s.story.image,
      ...s.seasonal.images,
      ...s.instagram.map((i) => i.image),
      ...cats.map((c) => c.image),
      ...upcoming.map((w) => w.image),
    ].filter((x): x is string => !!x)
    const media = ids.length
      ? await db
          .select({ id: mediaAssets.id, width: mediaAssets.width, height: mediaAssets.height, blur: mediaAssets.blur })
          .from(mediaAssets)
          .where(inArray(mediaAssets.id, [...new Set(ids)]))
      : []
    return c.json({ bestsellers, latest, workshops: upcoming, media: Object.fromEntries(media.map((m) => [m.id, m])) })
  })
  .get('/products', zValidator('query', productFilters), async (c) => c.json(await listProducts(db, c.req.valid('query'))))
  .get('/media', zValidator('query', z.object({ ids: z.string().max(2000) })), async (c) => {
    const ids = c.req
      .valid('query')
      .ids.split(',')
      .filter((x) => /^[a-f0-9]{16}$/.test(x))
      .slice(0, 50)
    const rows = ids.length
      ? await db
          .select({ id: mediaAssets.id, width: mediaAssets.width, height: mediaAssets.height, blur: mediaAssets.blur })
          .from(mediaAssets)
          .where(inArray(mediaAssets.id, ids))
      : []
    return c.json(Object.fromEntries(rows.map((m) => [m.id, m])))
  })
  .get('/products/by-ids', zValidator('query', z.object({ ids: z.string().max(2000) })), async (c) => {
    const ids = c.req
      .valid('query')
      .ids.split(',')
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 100)
    return c.json(await getProductsByIds(db, ids))
  })
  .get('/products/:slug', async (c) => {
    const p = await getProduct(db, c.req.param('slug'))
    return p ? c.json(p) : c.json(bad('Produkti nuk u gjet'), 404)
  })
  .get('/search', zValidator('query', z.object({ q: z.string().max(80) })), async (c) =>
    c.json(await searchProducts(db, c.req.valid('query').q)),
  )
  .get('/shipping-zones', async (c) => {
    const zones = await db
      .select({
        country: shippingZones.country,
        name: shippingZones.name,
        cities: shippingZones.cities,
        rate: shippingZones.rate,
        freeOver: shippingZones.freeOver,
        etaText: shippingZones.etaText,
      })
      .from(shippingZones)
      .where(eq(shippingZones.isActive, true))
      .orderBy(asc(shippingZones.sort))
    return c.json(zones)
  })
  .post('/cart/quote', zValidator('json', quoteInput), async (c) => c.json(await quoteCart(db, c.req.valid('json'))))
  .post(
    '/checkout',
    zValidator('json', checkoutInput, (r, c) => {
      if (!r.success) return c.json(bad(r.error.issues[0]?.message ?? 'Të dhëna të pavlefshme'), 400)
    }),
    async (c) => {
      if (!rateLimit(`checkout:${clientIp(c)}`, 10, 10 * 60_000))
        return c.json(bad('Shumë tentativa. Provoni pas pak minutash.'), 429)
      try {
        return c.json(await createOrder(db, c.req.valid('json')))
      } catch (e) {
        if (e instanceof CheckoutError) return c.json(bad(e.message, { quote: e.quote }), 409)
        throw e
      }
    },
  )
  .post('/orders/track', zValidator('json', trackInput), async (c) => {
    if (!rateLimit(`track:${clientIp(c)}`, 20, 10 * 60_000)) return c.json(bad('Shumë tentativa.'), 429)
    const { number, phone } = c.req.valid('json')
    const o = await trackOrder(db, number, phone)
    return o ? c.json(o) : c.json(bad('Nuk gjetëm porosi me këtë numër dhe telefon'), 404)
  })
  .post('/products/:id/reviews', zValidator('json', reviewInput), async (c) => {
    const id = Number(c.req.param('id'))
    const input = c.req.valid('json')
    if (input.website) return c.json({ ok: true }) // honeypot
    if (!rateLimit(`review:${clientIp(c)}`, 5, 60 * 60_000)) return c.json(bad('Shumë tentativa.'), 429)
    const [p] = await db.select({ name: products.name }).from(products).where(eq(products.id, id))
    if (!p) return c.json(bad('Produkti nuk u gjet'), 404)
    let announce: (() => void) | undefined
    await db.transaction(async (tx) => {
      await tx.insert(reviews).values({ productId: id, name: input.name, rating: input.rating, body: input.body })
      announce = await notifyAdmin(tx, {
        type: 'review',
        title: `Vlerësim i ri për ${p.name}`,
        body: `${'★'.repeat(input.rating)} — ${input.name}`,
        link: '/admin/vleresimet',
      })
    })
    announce?.()
    return c.json({ ok: true })
  })
  .get('/workshops', async (c) => {
    const rows = await db
      .select({
        id: workshops.id,
        slug: workshops.slug,
        title: workshops.title,
        summary: workshops.summary,
        image: workshops.image,
        startsAt: workshops.startsAt,
        durationMin: workshops.durationMin,
        location: workshops.location,
        price: workshops.price,
        capacity: workshops.capacity,
        taken: seatsTaken,
      })
      .from(workshops)
      .where(and(eq(workshops.status, 'published'), gte(workshops.startsAt, sql`now() - interval '1 day'`)))
      .orderBy(asc(workshops.startsAt))
    return c.json(rows)
  })
  .get('/workshops/:slug', async (c) => {
    const [w] = await db
      .select({
        id: workshops.id,
        slug: workshops.slug,
        title: workshops.title,
        summary: workshops.summary,
        description: workshops.description,
        image: workshops.image,
        startsAt: workshops.startsAt,
        durationMin: workshops.durationMin,
        location: workshops.location,
        price: workshops.price,
        capacity: workshops.capacity,
        taken: seatsTaken,
      })
      .from(workshops)
      .where(and(eq(workshops.slug, c.req.param('slug')), eq(workshops.status, 'published')))
    return w ? c.json(w) : c.json(bad('Workshop-i nuk u gjet'), 404)
  })
  .post(
    '/workshops/:slug/book',
    zValidator('json', bookingInput, (r, c) => {
      if (!r.success) return c.json(bad(r.error.issues[0]?.message ?? 'Të dhëna të pavlefshme'), 400)
    }),
    async (c) => {
      if (!rateLimit(`book:${clientIp(c)}`, 10, 60 * 60_000)) return c.json(bad('Shumë tentativa.'), 429)
      const input = c.req.valid('json')
      let announce: (() => void) | undefined
      const result = await db.transaction(async (tx) => {
        const [w] = await tx
          .select()
          .from(workshops)
          .where(and(eq(workshops.slug, c.req.param('slug')), eq(workshops.status, 'published')))
          .for('update')
        if (!w) return { error: 'Workshop-i nuk u gjet', status: 404 as const }
        if (w.startsAt < new Date()) return { error: 'Ky workshop ka kaluar', status: 409 as const }
        const [{ taken }] = (await tx
          .select({ taken: sql<number>`coalesce(sum(seats)::int, 0)` })
          .from(workshopBookings)
          .where(and(eq(workshopBookings.workshopId, w.id), sql`status <> 'anulluar'`))) as [{ taken: number }]
        const left = w.capacity - taken
        if (left < input.seats)
          return { error: left > 0 ? `Kanë mbetur vetëm ${left} vende` : 'Nuk ka më vende të lira', status: 409 as const }
        await tx.insert(workshopBookings).values({
          workshopId: w.id,
          name: input.name,
          phone: normalizePhone(input.phone),
          seats: input.seats,
          notes: input.notes || null,
        })
        announce = await notifyAdmin(tx, {
          type: 'booking',
          title: `Rezervim i ri: ${w.title}`,
          body: `${input.name} · ${input.seats} vend${input.seats > 1 ? 'e' : ''}`,
          link: `/admin/workshops/${w.id}`,
        })
        return { ok: true as const }
      })
      if ('error' in result) return c.json(bad(result.error ?? 'Gabim'), result.status ?? 409)
      announce?.()
      return c.json(result)
    },
  )
  .get('/pages/:slug', async (c) => {
    const [p] = await db
      .select({ slug: pages.slug, title: pages.title, body: pages.body, updatedAt: pages.updatedAt })
      .from(pages)
      .where(and(eq(pages.slug, c.req.param('slug')), eq(pages.isPublished, true)))
    return p ? c.json(p) : c.json(bad('Faqja nuk u gjet'), 404)
  })
