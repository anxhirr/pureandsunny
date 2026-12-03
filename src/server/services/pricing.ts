import { and, eq, inArray, sql } from 'drizzle-orm'
import type { DB, Tx } from '../../db'
import { discountCodes, giftCards, productImages, productOptionGroups, products, shippingZones } from '../../db/schema'
import type { OrderItemOption } from '../../db/schema'
import type { QuoteInput } from '../../shared/schemas'
import { formatLek } from '../../lib/format'
import { computeTotals, discountIsLive, matchZone, type Totals } from './pricing-core'
import { getSettings } from './settings'

export type QuoteLine = {
  key: number // index in the submitted cart
  kind: 'product' | 'giftcard'
  productId: number | null
  slug: string | null
  name: string
  image: { id: string; width: number; height: number; blur: string | null } | null
  unitPrice: number
  quantity: number
  maxQuantity: number | null
  options: OrderItemOption[]
  giftCard?: { amount: number; recipientName?: string; message?: string }
  error?: string
}

export type Quote = Totals & {
  lines: QuoteLine[]
  zone: { id: number; name: string; rate: number; etaText: string | null } | null
  discountCode: string | null
  discountError: string | null
  giftCard: { code: string; balance: number } | null
  giftCardError: string | null
  hasErrors: boolean
}

/**
 * Resolves a client cart against the database: current prices, stock, options,
 * shipping zone, discount code and gift card. With `lock`, product and gift-card
 * rows are locked FOR UPDATE (used while placing an order).
 */
export async function quoteCart(db: DB | Tx, input: QuoteInput, opts: { lock?: boolean } = {}): Promise<Quote> {
  const settings = await getSettings(db)
  const productIds = [...new Set(input.lines.flatMap((l) => (l.kind === 'product' ? [l.productId] : [])))]

  const rows = productIds.length
    ? await (opts.lock
        ? db.select().from(products).where(inArray(products.id, productIds)).for('update')
        : db.select().from(products).where(inArray(products.id, productIds)))
    : []
  const byId = new Map(rows.map((p) => [p.id, p]))

  const groups = productIds.length
    ? await db.query.productOptionGroups.findMany({
        where: inArray(productOptionGroups.productId, productIds),
        with: { values: true },
      })
    : []
  const firstImages = productIds.length
    ? await db
        .selectDistinctOn([productImages.productId])
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(productImages.productId, productImages.sort)
    : []
  const imgBy = new Map(firstImages.map((i) => [i.productId, i]))

  // Stock is shared by all lines of the same product (e.g. different scents).
  const wanted = new Map<number, number>()
  for (const l of input.lines) if (l.kind === 'product') wanted.set(l.productId, (wanted.get(l.productId) ?? 0) + l.quantity)

  const lines: QuoteLine[] = input.lines.map((l, key) => {
    if (l.kind === 'giftcard') {
      return {
        key,
        kind: 'giftcard',
        productId: null,
        slug: null,
        name: `Gift Card ${formatLek(l.amount)}`,
        image: null,
        unitPrice: l.amount,
        quantity: l.quantity,
        maxQuantity: 10,
        options: [],
        giftCard: { amount: l.amount, recipientName: l.recipientName, message: l.message },
      }
    }
    const p = byId.get(l.productId)
    const img = imgBy.get(l.productId)
    const base: QuoteLine = {
      key,
      kind: 'product',
      productId: l.productId,
      slug: p?.slug ?? null,
      name: p?.name ?? 'Produkt i panjohur',
      image: img ? { id: img.path, width: img.width, height: img.height, blur: img.blur } : null,
      unitPrice: p?.price ?? 0,
      quantity: l.quantity,
      maxQuantity: p?.trackStock ? p.stock : null,
      options: [],
    }
    if (!p || p.status !== 'active') return { ...base, error: 'Ky produkt nuk është më i disponueshëm' }

    let unit = p.price
    const options: OrderItemOption[] = []
    for (const g of groups.filter((g) => g.productId === p.id).sort((a, b) => a.sort - b.sort)) {
      const v = l.options[String(g.id)]
      if (g.type === 'select') {
        const val = g.values.find((x) => x.id === Number(v))
        if (!val) {
          if (g.required) return { ...base, error: `Zgjidhni: ${g.name}` }
          continue
        }
        unit += val.priceDelta
        options.push({ group: g.name, value: val.label, priceDelta: val.priceDelta })
      } else {
        const text = typeof v === 'string' ? v.trim().slice(0, g.maxLength ?? 120) : ''
        if (!text) {
          if (g.required) return { ...base, error: `Plotësoni: ${g.name}` }
          continue
        }
        unit += g.priceDelta
        options.push({ group: g.name, value: text, priceDelta: g.priceDelta })
      }
    }
    const line = { ...base, unitPrice: unit, options }
    if (p.trackStock && (wanted.get(p.id) ?? 0) > p.stock) {
      return { ...line, error: p.stock > 0 ? `Kanë mbetur vetëm ${p.stock} copë` : 'Ka mbaruar nga stoku' }
    }
    return line
  })

  const zones = await db.select().from(shippingZones)
  const zone = matchZone(zones, input.country, input.city)

  let discount = null as null | typeof discountCodes.$inferSelect
  let discountError: string | null = null
  if (input.discountCode) {
    const [d] = await db
      .select()
      .from(discountCodes)
      .where(eq(discountCodes.code, input.discountCode.toUpperCase()))
    if (!d || !discountIsLive(d)) discountError = 'Ky kod nuk është i vlefshëm'
    else discount = d
  }

  let gift = null as null | typeof giftCards.$inferSelect
  let giftCardError: string | null = null
  if (input.giftCardCode) {
    const code = input.giftCardCode.toUpperCase().replace(/\s+/g, '')
    const q = db.select().from(giftCards).where(and(eq(giftCards.code, code)))
    const [g] = await (opts.lock ? q.for('update') : q)
    if (!g || g.status === 'void' || g.status === 'pending') giftCardError = 'Kjo kartë dhuratë nuk është aktive'
    else if (g.balance <= 0) giftCardError = 'Kjo kartë dhuratë nuk ka më bilanc'
    else gift = g
  }

  const valid = lines.filter((l) => !l.error)
  const totals = computeTotals({
    lines: valid.map((l) => ({ unitPrice: l.unitPrice, quantity: l.quantity, isGiftCard: l.kind === 'giftcard' })),
    zone: zone ? { id: zone.id, rate: zone.rate, freeOver: zone.freeOver } : null,
    globalFreeShippingOver: settings.checkout.freeShippingOver,
    discount: discount ? { type: discount.type, value: discount.value, minSubtotal: discount.minSubtotal } : null,
    giftCardBalance: gift?.balance ?? 0,
    giftWrapPrice: input.giftWrap ? settings.checkout.giftWrapPrice : 0,
  })
  if (discount && totals.discount === 0 && !discountError) {
    discountError = `Ky kod vlen për porosi mbi ${formatLek(discount.minSubtotal)}`
  }

  return {
    ...totals,
    lines,
    zone: zone ? { id: zone.id, name: zone.name, rate: zone.rate, etaText: zone.etaText } : null,
    discountCode: discount && totals.discount > 0 ? discount.code : null,
    discountError,
    giftCard: gift ? { code: gift.code, balance: gift.balance } : null,
    giftCardError,
    hasErrors: lines.some((l) => l.error),
  }
}

export async function incrementDiscountUse(tx: Tx, code: string) {
  await tx
    .update(discountCodes)
    .set({ usedCount: sql`${discountCodes.usedCount} + 1` })
    .where(eq(discountCodes.code, code))
}
