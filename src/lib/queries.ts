import { queryOptions } from '@tanstack/react-query'
import type { ProductFilters } from '#/shared/schemas'
import { api, unwrap } from './api'

export const siteQuery = () =>
  queryOptions({ queryKey: ['site'], queryFn: () => unwrap(api.site.$get()), staleTime: 5 * 60_000 })

export const homeQuery = () => queryOptions({ queryKey: ['home'], queryFn: () => unwrap(api.home.$get()) })

const clean = (f: ProductFilters) =>
  Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== '' && v !== false).map(([k, v]) => [k, String(v)]))

export const productsQuery = (f: ProductFilters) =>
  queryOptions({
    queryKey: ['products', clean(f)],
    queryFn: () => unwrap(api.products.$get({ query: clean(f) })),
    placeholderData: (prev) => prev,
  })

export const productQuery = (slug: string) =>
  queryOptions({ queryKey: ['product', slug], queryFn: () => unwrap(api.products[':slug'].$get({ param: { slug } })) })

export const searchQuery = (q: string) =>
  queryOptions({
    queryKey: ['search', q],
    queryFn: () => unwrap(api.search.$get({ query: { q } })),
    enabled: q.trim().length >= 2,
    staleTime: 60_000,
  })

export const shippingZonesQuery = () =>
  queryOptions({ queryKey: ['shipping-zones'], queryFn: () => unwrap(api['shipping-zones'].$get()), staleTime: 10 * 60_000 })

export const workshopsQuery = () => queryOptions({ queryKey: ['workshops'], queryFn: () => unwrap(api.workshops.$get()) })

export const workshopQuery = (slug: string) =>
  queryOptions({ queryKey: ['workshop', slug], queryFn: () => unwrap(api.workshops[':slug'].$get({ param: { slug } })) })

export const pageQuery = (slug: string) =>
  queryOptions({ queryKey: ['page', slug], queryFn: () => unwrap(api.pages[':slug'].$get({ param: { slug } })) })

export const productsByIdsQuery = (ids: number[]) =>
  queryOptions({
    queryKey: ['products-by-ids', ids],
    queryFn: () => unwrap(api.products['by-ids'].$get({ query: { ids: ids.join(',') } })),
    enabled: ids.length > 0,
  })

export const mediaQuery = (ids: string[]) =>
  queryOptions({
    queryKey: ['media', ids],
    queryFn: () => unwrap(api.media.$get({ query: { ids: ids.join(',') } })),
    staleTime: Infinity,
  })

export const trackQuery = (number: string, phone: string) =>
  queryOptions({
    queryKey: ['track', number, phone],
    queryFn: () => unwrap(api.orders.track.$post({ json: { number, phone } })),
    retry: false,
  })
