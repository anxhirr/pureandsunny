import { createFileRoute, notFound } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Listing } from '#/components/shop/listing'
import { productsQuery, siteQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'
import { productFilters } from '#/shared/schemas'
import type { CategoryNode } from '#/server/services/catalog'

const search = productFilters.omit({ kategoria: true })

function findCategory(categories: CategoryNode[], slug: string) {
  for (const root of categories) {
    if (root.slug === slug) return { category: root, parent: undefined }
    const child = root.children.find((c) => c.slug === slug)
    if (child) return { category: child, parent: root }
  }
  return null
}

export const Route = createFileRoute('/_shop/kategoria/$slug')({
  validateSearch: search,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, params, deps }) => {
    const site = await context.queryClient.ensureQueryData(siteQuery())
    const found = findCategory(site.categories, params.slug)
    if (!found) throw notFound()
    await context.queryClient.ensureQueryData(productsQuery({ ...deps, kategoria: params.slug }))
    return { name: found.category.name, description: found.category.description, image: found.category.image }
  },
  head: ({ loaderData, params }) =>
    seo({
      title: loaderData?.name,
      description: loaderData?.description ?? `${loaderData?.name ?? ''} — bërë me dorë nga Pure & Sunny.`,
      image: loaderData?.image,
      path: `/kategoria/${params.slug}`,
    }),
  component: CategoryPage,
})

function CategoryPage() {
  const { slug } = Route.useParams()
  const s = Route.useSearch()
  const { data: site } = useSuspenseQuery(siteQuery())
  const found = findCategory(site.categories, slug)!
  const crumbs = [
    ...(found.parent ? [{ name: found.parent.name, slug: found.parent.slug }] : []),
    { name: found.category.name },
  ]
  return <Listing category={slug} search={s} title={found.category.name} description={found.category.description} crumbs={crumbs} />
}
