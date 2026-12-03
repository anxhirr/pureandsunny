/**
 * Pure pricing math (no DB) so it can be unit-tested in isolation.
 * Every total shown to the customer and stored on an order comes from here.
 */

export type PricedLine = { unitPrice: number; quantity: number; isGiftCard: boolean }
export type Zone = { id: number; rate: number; freeOver: number | null }
export type Discount = { type: 'percent' | 'fixed'; value: number; minSubtotal: number }

export type TotalsInput = {
  lines: PricedLine[]
  zone: Zone | null
  globalFreeShippingOver: number
  discount: Discount | null
  giftCardBalance: number
  giftWrapPrice: number
}

export type Totals = {
  subtotal: number
  /** subtotal of physical goods (gift cards don't count for discounts or shipping) */
  merchandise: number
  shipping: number
  freeShippingOver: number | null
  remainingForFreeShipping: number
  discount: number
  giftWrap: number
  giftCardAmount: number
  total: number
}

export function computeTotals(i: TotalsInput): Totals {
  const subtotal = i.lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)
  const merchandise = i.lines.filter((l) => !l.isGiftCard).reduce((s, l) => s + l.unitPrice * l.quantity, 0)

  let discount = 0
  if (i.discount && merchandise >= i.discount.minSubtotal) {
    discount =
      i.discount.type === 'percent'
        ? Math.round((merchandise * Math.min(i.discount.value, 100)) / 100)
        : Math.min(i.discount.value, merchandise)
  }

  const freeShippingOver = i.zone?.freeOver ?? (i.globalFreeShippingOver || null)
  const afterDiscount = merchandise - discount
  const physical = merchandise > 0
  let shipping = 0
  if (physical && i.zone) shipping = freeShippingOver != null && afterDiscount >= freeShippingOver ? 0 : i.zone.rate
  const remainingForFreeShipping =
    physical && freeShippingOver != null ? Math.max(0, freeShippingOver - afterDiscount) : 0

  const giftWrap = physical ? i.giftWrapPrice : 0
  const beforeGiftCard = subtotal - discount + shipping + giftWrap
  // A gift card can't be used to buy another gift card.
  const giftCardEligible = beforeGiftCard - (subtotal - merchandise)
  const giftCardAmount = Math.max(0, Math.min(i.giftCardBalance, giftCardEligible))

  return {
    subtotal,
    merchandise,
    shipping,
    freeShippingOver,
    remainingForFreeShipping,
    discount,
    giftWrap,
    giftCardAmount,
    total: beforeGiftCard - giftCardAmount,
  }
}

export function discountIsLive(
  d: { isActive: boolean; startsAt: Date | null; endsAt: Date | null; usageLimit: number | null; usedCount: number },
  now = new Date(),
) {
  if (!d.isActive) return false
  if (d.startsAt && d.startsAt > now) return false
  if (d.endsAt && d.endsAt < now) return false
  if (d.usageLimit != null && d.usedCount >= d.usageLimit) return false
  return true
}

/** Picks the most specific zone: a city match wins over a whole-country zone. */
export function matchZone<Z extends { country: string; cities: string[]; isActive: boolean; sort: number }>(
  zones: Z[],
  country: string | undefined,
  city: string | undefined,
): Z | null {
  if (!country) return null
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/ë/g, 'e')
      .trim()
  const c = city ? norm(city) : ''
  const active = zones.filter((z) => z.isActive && z.country === country).sort((a, b) => a.sort - b.sort)
  return (c && active.find((z) => z.cities.some((x) => norm(x) === c))) || active.find((z) => z.cities.length === 0) || null
}
