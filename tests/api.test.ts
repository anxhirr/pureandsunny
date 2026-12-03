/**
 * End-to-end API tests: the Hono app called in-process against the test DB.
 * Every test file run starts from an empty database with its own fixtures.
 */
import { beforeAll, describe, expect, test } from 'bun:test'
import { eq, sql } from 'drizzle-orm'
import { db } from '../src/db'
import { adminUsers, giftCards, orders, products, shippingZones, discountCodes, workshops } from '../src/db/schema'
import { app } from '../src/server/app'
import { setOrderStatus } from '../src/server/services/orders'

let ip = 0
/** Each request gets its own client IP so the per-IP rate limits never trip. */
function call(path: string, init: { method?: string; json?: unknown; cookie?: string } = {}) {
  const headers: Record<string, string> = { 'x-real-ip': `10.0.0.${++ip}` }
  if (init.json !== undefined) headers['content-type'] = 'application/json'
  if (init.cookie) headers.cookie = init.cookie
  return app.request(`/api${path}`, {
    method: init.method ?? (init.json !== undefined ? 'POST' : 'GET'),
    headers,
    body: init.json !== undefined ? JSON.stringify(init.json) : undefined,
  })
}

const customer = {
  customerName: 'Test Klient',
  phone: '069 123 4567',
  email: '',
  country: 'AL',
  city: 'Tiranë',
  address: 'Rr. e Testit 1',
  acceptTerms: true,
} as const

let soap: number
let lastOne: number
let workshopSlug: string

beforeAll(async () => {
  const tables = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public'`,
  )
  const names = [...tables].map((t) => `"${t.tablename}"`).join(', ')
  await db.execute(sql.raw(`truncate ${names} restart identity cascade`))

  const [p1, p2] = await db
    .insert(products)
    .values([
      { slug: 'sapun-test', name: 'Sapun Test', price: 1000, stock: 10, status: 'active' },
      { slug: 'i-fundit', name: 'I fundit', price: 800, stock: 1, status: 'active' },
      { slug: 'draft', name: 'Draft', price: 500, stock: 5, status: 'draft' },
    ])
    .returning()
  soap = p1!.id
  lastOne = p2!.id
  await db.insert(shippingZones).values([
    { name: 'Tiranë', country: 'AL', cities: ['Tiranë'], rate: 200, sort: 1 },
    { name: 'Shqipëri', country: 'AL', cities: [], rate: 400, sort: 2 },
    { name: 'Kosovë', country: 'XK', cities: [], rate: 900, freeOver: 15000, sort: 3 },
  ])
  await db.insert(discountCodes).values({ code: 'DIMER10', type: 'percent', value: 10 })
  const [w] = await db
    .insert(workshops)
    .values({
      slug: 'qirinj-test',
      title: 'Workshop qirinjsh',
      startsAt: new Date(Date.now() + 7 * 864e5),
      price: 3000,
      capacity: 4,
      status: 'published',
    })
    .returning()
  workshopSlug = w!.slug
  await db.insert(adminUsers).values({ email: 'test@pureandsunny.com', name: 'Test', passwordHash: await Bun.password.hash('test-password-123') })
})

const line = (productId: number, quantity: number) => ({ kind: 'product' as const, productId, quantity, options: {} })

describe('cart quote', () => {
  test('prices lines and picks the city zone', async () => {
    const r = await call('/cart/quote', { json: { lines: [line(soap, 2)], country: 'AL', city: 'tirane' } })
    const q = await r.json()
    expect(r.status).toBe(200)
    expect(q.subtotal).toBe(2000)
    expect(q.shipping).toBe(200)
    expect(q.total).toBe(2200)
  })

  test('applies a discount code, case-insensitive', async () => {
    const q = await (await call('/cart/quote', { json: { lines: [line(soap, 2)], country: 'AL', city: 'Durrës', discountCode: 'dimer10' } })).json()
    expect(q.discount).toBe(200)
    expect(q.shipping).toBe(400)
    expect(q.total).toBe(2200)
  })

  test('flags draft products and unknown codes', async () => {
    const draftId = soap + 2
    const q = await (await call('/cart/quote', { json: { lines: [line(draftId, 1)], discountCode: 'NUK-EKZISTON' } })).json()
    expect(q.lines[0].error).toBeTruthy()
    expect(q.discountError).toBeTruthy()
  })
})

describe('checkout', () => {
  test('rejects invalid input with an Albanian message', async () => {
    const r = await call('/checkout', { json: { ...customer, phone: '12', lines: [line(soap, 1)] } })
    expect(r.status).toBe(400)
    expect((await r.json()).error).toContain('telefonit')
  })

  test('places an order, decrements stock, and can be tracked by phone', async () => {
    const r = await call('/checkout', { json: { ...customer, lines: [line(soap, 3)] } })
    expect(r.status).toBe(200)
    const { number, total } = await r.json()
    expect(number).toMatch(/^PS-\d{2}-\d{5}$/)
    expect(total).toBe(3200)
    const [p] = await db.select().from(products).where(eq(products.id, soap))
    expect(p!.stock).toBe(7)

    const ok = await call('/orders/track', { json: { number, phone: '+355691234567' } })
    expect(ok.status).toBe(200)
    expect((await ok.json()).number).toBe(number)
    const bad = await call('/orders/track', { json: { number, phone: '0690000000' } })
    expect(bad.status).toBe(404)
  })

  test('refuses more than the stock', async () => {
    const r = await call('/checkout', { json: { ...customer, lines: [line(soap, 50)] } })
    expect(r.status).toBe(409)
  })

  test('concurrent checkouts never oversell the last item', async () => {
    const results = await Promise.all(Array.from({ length: 5 }, () => call('/checkout', { json: { ...customer, lines: [line(lastOne, 1)] } })))
    expect(results.filter((r) => r.status === 200)).toHaveLength(1)
    expect(results.filter((r) => r.status === 409)).toHaveLength(4)
    const [p] = await db.select().from(products).where(eq(products.id, lastOne))
    expect(p!.stock).toBe(0)
  })

  test('cancelling an order puts the stock back', async () => {
    const { number } = await (await call('/checkout', { json: { ...customer, lines: [line(soap, 2)] } })).json()
    const [o] = await db.select().from(orders).where(eq(orders.number, number))
    const before = (await db.select().from(products).where(eq(products.id, soap)))[0]!.stock
    await setOrderStatus(db, o!.id, 'anulluar', 'test')
    const after = (await db.select().from(products).where(eq(products.id, soap)))[0]!.stock
    expect(after).toBe(before + 2)
  })
})

describe('gift cards', () => {
  test('bought card is pending, activates on delivery, then pays for an order', async () => {
    const r = await call('/checkout', { json: { ...customer, lines: [{ kind: 'giftcard', amount: 2000, quantity: 1, recipientName: 'Ana' }] } })
    expect(r.status).toBe(200)
    const { number, total } = await r.json()
    expect(total).toBe(2000) // no shipping for a digital card
    const [o] = await db.select().from(orders).where(eq(orders.number, number))
    const [card] = await db.select().from(giftCards).where(eq(giftCards.orderId, o!.id))
    expect(card!.status).toBe('pending')

    const unusable = await (await call('/cart/quote', { json: { lines: [line(soap, 1)], giftCardCode: card!.code } })).json()
    expect(unusable.giftCardAmount).toBe(0)
    expect(unusable.giftCardError).toBeTruthy()

    await setOrderStatus(db, o!.id, 'dorezuar')
    const [active] = await db.select().from(giftCards).where(eq(giftCards.id, card!.id))
    expect(active!.status).toBe('active')

    const paid = await call('/checkout', { json: { ...customer, lines: [line(soap, 1)], giftCardCode: card!.code } })
    expect((await paid.json()).total).toBe(0) // 1000 + 200 shipping, all covered
    const [spent] = await db.select().from(giftCards).where(eq(giftCards.id, card!.id))
    expect(spent!.balance).toBe(800)
  })
})

describe('workshops', () => {
  test('bookings stop at capacity, even when concurrent', async () => {
    const book = (seats: number) => call(`/workshops/${workshopSlug}/book`, { json: { name: 'Test', phone: '0691234567', seats } })
    const results = await Promise.all([book(2), book(2), book(2)])
    expect(results.filter((r) => r.status === 200)).toHaveLength(2)
    const full = await book(1)
    expect(full.status).toBe(409)
    expect((await full.json()).error).toBe('Nuk ka më vende të lira')
  })
})

describe('admin', () => {
  test('admin API requires a session', async () => {
    expect((await call('/admin/orders')).status).toBe(401)
  })

  test('wrong password is rejected; right one opens a session', async () => {
    const bad = await call('/admin/login', { json: { email: 'test@pureandsunny.com', password: 'gabim-gabim-gabim' } })
    expect(bad.status).toBe(401)
    const ok = await call('/admin/login', { json: { email: 'test@pureandsunny.com', password: 'test-password-123' } })
    expect(ok.status).toBe(200)
    const cookie = ok.headers.get('set-cookie')!.split(';')[0]!
    const list = await call('/admin/orders', { cookie })
    expect(list.status).toBe(200)
    expect((await list.json()).total).toBeGreaterThan(0)
  })

  test('cross-origin mutations are blocked', async () => {
    const r = await app.request('/api/checkout', {
      method: 'POST',
      headers: { origin: 'https://evil.example', host: 'pureandsunny.com', 'content-type': 'application/json' },
      body: '{}',
    })
    expect(r.status).toBe(403)
  })
})
