import { z } from 'zod'
import { createPersistentStore } from './create-store'

const store = createPersistentStore<number[]>('ps-wishlist-v1', [], (v) => {
  const r = z.array(z.number().int()).max(200).safeParse(v)
  return r.success ? r.data : null
})

export const useWishlist = store.useStore
export const useIsWished = (id: number) => store.useStore((s) => s.includes(id))
export const toggleWish = (id: number) => store.set((s) => (s.includes(id) ? s.filter((x) => x !== id) : [id, ...s]))
