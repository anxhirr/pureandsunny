import { describe, expect, test } from 'bun:test'
import { computeTotals, discountIsLive, matchZone, type TotalsInput } from '../src/server/services/pricing-core'

const base: TotalsInput = {
  lines: [{ unitPrice: 1200, quantity: 2, isGiftCard: false }],
  zone: { id: 1, rate: 300, freeOver: null },
  globalFreeShippingOver: 5000,
  discount: null,
  giftCardBalance: 0,
  giftWrapPrice: 0,
}

describe('computeTotals', () => {
  test('subtotal + zone shipping', () => {
    const t = computeTotals(base)
    expect(t.subtotal).toBe(2400)
    expect(t.shipping).toBe(300)
    expect(t.total).toBe(2700)
    expect(t.remainingForFreeShipping).toBe(2600)
  })

  test('free shipping once the threshold is reached', () => {
    const t = computeTotals({ ...base, lines: [{ unitPrice: 2500, quantity: 2, isGiftCard: false }] })
    expect(t.shipping).toBe(0)
    expect(t.remainingForFreeShipping).toBe(0)
    expect(t.total).toBe(5000)
  })

  test('a zone threshold overrides the global one', () => {
    const t = computeTotals({ ...base, zone: { id: 2, rate: 700, freeOver: 10000 }, lines: [{ unitPrice: 6000, quantity: 1, isGiftCard: false }] })
    expect(t.shipping).toBe(700)
    expect(t.freeShippingOver).toBe(10000)
  })

  test('free shipping is judged after the discount', () => {
    const t = computeTotals({
      ...base,
      lines: [{ unitPrice: 5000, quantity: 1, isGiftCard: false }],
      discount: { type: 'percent', value: 10, minSubtotal: 0 },
    })
    expect(t.discount).toBe(500)
    expect(t.shipping).toBe(300)
    expect(t.total).toBe(4800)
  })

  test('percent discount respects the minimum subtotal', () => {
    const d = { type: 'percent' as const, value: 20, minSubtotal: 3000 }
    expect(computeTotals({ ...base, discount: d }).discount).toBe(0)
    expect(computeTotals({ ...base, discount: d, lines: [{ unitPrice: 1500, quantity: 2, isGiftCard: false }] }).discount).toBe(600)
  })

  test('fixed discount never exceeds the merchandise', () => {
    const t = computeTotals({ ...base, discount: { type: 'fixed', value: 99999, minSubtotal: 0 } })
    expect(t.discount).toBe(2400)
    expect(t.total).toBe(300)
  })

  test('no shipping or gift wrap when the cart holds only gift cards', () => {
    const t = computeTotals({ ...base, lines: [{ unitPrice: 5000, quantity: 1, isGiftCard: true }], giftWrapPrice: 200 })
    expect(t.shipping).toBe(0)
    expect(t.giftWrap).toBe(0)
    expect(t.total).toBe(5000)
  })

  test('discounts ignore gift card lines', () => {
    const t = computeTotals({
      ...base,
      lines: [
        { unitPrice: 1000, quantity: 1, isGiftCard: false },
        { unitPrice: 5000, quantity: 1, isGiftCard: true },
      ],
      discount: { type: 'percent', value: 50, minSubtotal: 0 },
    })
    expect(t.discount).toBe(500)
  })

  test('gift card pays up to its balance', () => {
    const t = computeTotals({ ...base, giftCardBalance: 1000 })
    expect(t.giftCardAmount).toBe(1000)
    expect(t.total).toBe(1700)
  })

  test('gift card cannot exceed the order or buy another gift card', () => {
    const t = computeTotals({
      ...base,
      lines: [
        { unitPrice: 1000, quantity: 1, isGiftCard: false },
        { unitPrice: 5000, quantity: 1, isGiftCard: true },
      ],
      giftCardBalance: 50000,
    })
    expect(t.giftCardAmount).toBe(1300) // 1000 goods + 300 shipping
    expect(t.total).toBe(5000)
  })

  test('gift wrap is added for physical goods', () => {
    expect(computeTotals({ ...base, giftWrapPrice: 250 }).total).toBe(2950)
  })

  test('no zone selected yet → no shipping', () => {
    expect(computeTotals({ ...base, zone: null }).shipping).toBe(0)
  })
})

describe('discountIsLive', () => {
  const d = { isActive: true, startsAt: null, endsAt: null, usageLimit: null, usedCount: 0 }
  const now = new Date('2026-12-01T12:00:00Z')
  test('active', () => expect(discountIsLive(d, now)).toBe(true))
  test('disabled', () => expect(discountIsLive({ ...d, isActive: false }, now)).toBe(false))
  test('not started', () => expect(discountIsLive({ ...d, startsAt: new Date('2026-12-02') }, now)).toBe(false))
  test('expired', () => expect(discountIsLive({ ...d, endsAt: new Date('2026-11-30') }, now)).toBe(false))
  test('used up', () => expect(discountIsLive({ ...d, usageLimit: 5, usedCount: 5 }, now)).toBe(false))
})

describe('matchZone', () => {
  const zones = [
    { id: 1, country: 'AL', cities: [], isActive: true, sort: 2 },
    { id: 2, country: 'AL', cities: ['Tiranë'], isActive: true, sort: 1 },
    { id: 3, country: 'XK', cities: [], isActive: false, sort: 1 },
  ]
  test('city zone wins, accent-insensitive', () => expect(matchZone(zones, 'AL', ' tirane ')?.id).toBe(2))
  test('falls back to whole-country zone', () => expect(matchZone(zones, 'AL', 'Durrës')?.id).toBe(1))
  test('inactive zones are ignored', () => expect(matchZone(zones, 'XK', 'Prishtinë')).toBeNull())
  test('no country → null', () => expect(matchZone(zones, undefined, 'Tiranë')).toBeNull())
})
