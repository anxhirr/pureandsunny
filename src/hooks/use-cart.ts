import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { cartLine, type CartLine, type QuoteInput } from '#/shared/schemas'
import { api, unwrap } from '#/lib/api'
import { createPersistentStore } from './create-store'

type CartState = { lines: CartLine[]; giftWrap: boolean; giftMessage: string; discountCode: string; giftCardCode: string }
const EMPTY: CartState = { lines: [], giftWrap: false, giftMessage: '', discountCode: '', giftCardCode: '' }

const schema = z.object({
  lines: z.array(cartLine).max(50),
  giftWrap: z.boolean().default(false),
  giftMessage: z.string().default(''),
  discountCode: z.string().default(''),
  giftCardCode: z.string().default(''),
})

export const cartStore = createPersistentStore<CartState>('ps-cart-v1', EMPTY, (v) => {
  const r = schema.safeParse(v)
  return r.success ? r.data : null
})

/** Listeners that want to know when something was added (cart badge bump, drawer open). */
const addedListeners = new Set<() => void>()
export const onCartAdd = (fn: () => void) => {
  addedListeners.add(fn)
  return () => void addedListeners.delete(fn)
}

const sameLine = (a: CartLine, b: CartLine) =>
  a.kind === 'product' && b.kind === 'product'
    ? a.productId === b.productId && JSON.stringify(a.options) === JSON.stringify(b.options)
    : a.kind === 'giftcard' && b.kind === 'giftcard'
      ? a.amount === b.amount && a.recipientName === b.recipientName && a.message === b.message
      : false

export const cart = {
  add(line: CartLine) {
    cartStore.set((s) => {
      const i = s.lines.findIndex((l) => sameLine(l, line))
      if (i === -1) return { ...s, lines: [...s.lines, line] }
      const lines = s.lines.slice()
      lines[i] = { ...lines[i]!, quantity: Math.min(99, lines[i]!.quantity + line.quantity) } as CartLine
      return { ...s, lines }
    })
    addedListeners.forEach((l) => l())
  },
  setQuantity(index: number, quantity: number) {
    cartStore.set((s) => ({
      ...s,
      lines:
        quantity <= 0
          ? s.lines.filter((_, i) => i !== index)
          : s.lines.map((l, i) => (i === index ? ({ ...l, quantity: Math.min(99, quantity) } as CartLine) : l)),
    }))
  },
  remove(index: number) {
    cartStore.set((s) => ({ ...s, lines: s.lines.filter((_, i) => i !== index) }))
  },
  patch(p: Partial<CartState>) {
    cartStore.set((s) => ({ ...s, ...p }))
  },
  clear() {
    cartStore.set(EMPTY)
  },
}

export const useCart = cartStore.useStore
export const useCartCount = () => cartStore.useStore((s) => s.lines.reduce((n, l) => n + l.quantity, 0))

/** Server-side price quote for the current cart (+ optional destination). */
export function useQuote(extra: Pick<QuoteInput, 'country' | 'city'> = {}) {
  const s = useCart()
  const input: QuoteInput = {
    lines: s.lines,
    giftWrap: s.giftWrap,
    discountCode: s.discountCode || undefined,
    giftCardCode: s.giftCardCode || undefined,
    ...extra,
  }
  return useQuery({
    queryKey: ['quote', input],
    queryFn: () => unwrap(api.cart.quote.$post({ json: input })),
    enabled: s.lines.length > 0,
    placeholderData: (prev) => prev,
    staleTime: 15_000,
  })
}
export type Quote = NonNullable<ReturnType<typeof useQuote>['data']>
