import { createFileRoute } from '@tanstack/react-router'
import { Listing } from '#/components/shop/listing'
import { productsQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'
import { productFilters } from '#/shared/schemas'

const TITLES = { 'te-rejat': 'Të rejat', 'me-te-shiturat': 'Më të shiturat', oferta: 'Oferta' } as const

export const Route = createFileRoute('/_shop/dyqani')({
  validateSearch: productFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(productsQuery(deps)),
  head: ({ match }) => {
    const k = match.search.koleksioni
    return seo({
      title: k ? TITLES[k] : 'Dyqani',
      description: 'Të gjitha produktet Pure & Sunny: kozmetikë natyrale, qirinj artizanalë, dekor shtëpie dhe sete dhuratash.',
      path: k ? `/dyqani?koleksioni=${k}` : '/dyqani',
    })
  },
  component: Shop,
})

function Shop() {
  const search = Route.useSearch()
  const k = search.koleksioni
  return (
    <Listing
      search={search}
      title={search.q ? `Rezultatet për “${search.q}”` : k ? TITLES[k] : 'Dyqani'}
      description={k ? undefined : 'Gjithçka e bërë me dorë në punishten tonë — nga sapunët e pjekur ngadalë te qirinjtë e derdhur një nga një.'}
      crumbs={[{ name: 'Dyqani' }]}
    />
  )
}
