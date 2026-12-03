import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Heart } from 'lucide-react'
import { PageHeader } from '#/components/shop/page-header'
import { ProductGrid } from '#/components/shop/product-card'
import { Button } from '#/components/ui/button'
import { useWishlist } from '#/hooks/use-wishlist'
import { productsByIdsQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_shop/te-preferuarat')({
  head: () => seo({ title: 'Të preferuarat', path: '/te-preferuarat', noindex: true }),
  component: Wishlist,
})

function Wishlist() {
  const ids = useWishlist()
  const { data, isPending } = useQuery(productsByIdsQuery(ids))
  return (
    <div className="pb-10">
      <PageHeader eyebrow="Lista juaj" title="Të preferuarat" crumb="Të preferuarat" intro="Ruhen në këtë pajisje — pa nevojë për llogari." />
      <div className="mx-auto mt-10 max-w-[1400px] px-5 md:px-8">
        {ids.length === 0 ? (
          <div className="flex flex-col items-center rounded-[2rem] bg-paper-2/70 px-6 py-20 text-center">
            <Heart className="size-8 text-blush-deep" strokeWidth={1.4} />
            <p className="mt-5 font-display text-3xl">Ende asgjë këtu</p>
            <p className="mt-2 text-sm text-ink-soft">Shtypni zemrën te çdo produkt për ta ruajtur për më vonë.</p>
            <Button asChild className="mt-7">
              <Link to="/dyqani">Shko te dyqani</Link>
            </Button>
          </div>
        ) : isPending ? (
          <div className="h-80" />
        ) : (
          <ProductGrid products={data ?? []} />
        )}
      </div>
    </div>
  )
}
