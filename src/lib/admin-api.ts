import { queryOptions } from '@tanstack/react-query'
import { api, unwrap } from './api'

export const admin = api.admin

export const meQuery = () => queryOptions({ queryKey: ['admin', 'me'], queryFn: () => unwrap(admin.me.$get()), retry: false, staleTime: 60_000 })
export const dashboardQuery = () => queryOptions({ queryKey: ['admin', 'dashboard'], queryFn: () => unwrap(admin.dashboard.$get()) })
export const notificationsQuery = () =>
  queryOptions({ queryKey: ['admin', 'notifications'], queryFn: () => unwrap(admin.notifications.$get()), refetchInterval: 120_000 })

export type OrderListParams = { q?: string; status?: string; page?: number; from?: string; to?: string }
export const ordersQuery = (p: OrderListParams) =>
  queryOptions({
    queryKey: ['admin', 'orders', p],
    queryFn: () =>
      unwrap(
        admin.orders.$get({
          query: Object.fromEntries(Object.entries({ ...p, pageSize: 25 }).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])) as never,
        }),
      ),
    placeholderData: (prev) => prev,
  })
export const orderQuery = (id: number) =>
  queryOptions({ queryKey: ['admin', 'order', id], queryFn: () => unwrap(admin.orders[':id'].$get({ param: { id: String(id) } })) })

export const adminProductsQuery = (p: Record<string, string | undefined>) =>
  queryOptions({
    queryKey: ['admin', 'products', p],
    queryFn: () => unwrap(admin.products.$get({ query: Object.fromEntries(Object.entries(p).filter(([, v]) => v)) as never })),
    placeholderData: (prev) => prev,
  })
export const adminProductQuery = (id: number) =>
  queryOptions({ queryKey: ['admin', 'product', id], queryFn: () => unwrap(admin.products[':id'].$get({ param: { id: String(id) } })) })
export const adminCategoriesQuery = () => queryOptions({ queryKey: ['admin', 'categories'], queryFn: () => unwrap(admin.categories.$get()) })
export const mediaLibraryQuery = () => queryOptions({ queryKey: ['admin', 'media'], queryFn: () => unwrap(admin.media.$get()) })
export const adminWorkshopsQuery = () => queryOptions({ queryKey: ['admin', 'workshops'], queryFn: () => unwrap(admin.workshops.$get()) })
export const adminWorkshopQuery = (id: number) =>
  queryOptions({ queryKey: ['admin', 'workshop', id], queryFn: () => unwrap(admin.workshops[':id'].$get({ param: { id: String(id) } })) })
export const giftCardsQuery = (q?: string) =>
  queryOptions({ queryKey: ['admin', 'gift-cards', q ?? ''], queryFn: () => unwrap(admin['gift-cards'].$get({ query: q ? { q } : {} })), placeholderData: (p) => p })
export const giftCardQuery = (id: number) =>
  queryOptions({ queryKey: ['admin', 'gift-card', id], queryFn: () => unwrap(admin['gift-cards'][':id'].$get({ param: { id: String(id) } })) })
export const discountsQuery = () => queryOptions({ queryKey: ['admin', 'discounts'], queryFn: () => unwrap(admin.discounts.$get()) })
export const zonesQuery = () => queryOptions({ queryKey: ['admin', 'zones'], queryFn: () => unwrap(admin['shipping-zones'].$get()) })
export const reviewsQuery = (status: 'pending' | 'approved' | 'rejected' | 'all') =>
  queryOptions({ queryKey: ['admin', 'reviews', status], queryFn: () => unwrap(admin.reviews.$get({ query: { status } })) })
export const pagesQuery = () => queryOptions({ queryKey: ['admin', 'pages'], queryFn: () => unwrap(admin.pages.$get()) })
export const settingsQuery = () => queryOptions({ queryKey: ['admin', 'settings'], queryFn: () => unwrap(admin.settings.$get()) })
export const usersQuery = () => queryOptions({ queryKey: ['admin', 'users'], queryFn: () => unwrap(admin.users.$get()) })
