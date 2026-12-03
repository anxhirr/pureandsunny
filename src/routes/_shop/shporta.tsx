import { Link, createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ArrowRight, Gift } from 'lucide-react'
import { Seed } from '#/components/brand/seed'
import { CartLines, FreeShippingBar } from '#/components/shop/cart-drawer'
import { Codes, Totals } from '#/components/shop/summary'
import { Button } from '#/components/ui/button'
import { Textarea } from '#/components/ui/textarea'
import { cart, useCart, useQuote } from '#/hooks/use-cart'
import { useHydrated } from '#/hooks/use-hydrated'
import { formatLek } from '#/lib/format'
import { siteQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_shop/shporta')({
  head: () => seo({ title: 'Shporta', path: '/shporta', noindex: true }),
  component: CartPage,
})

function CartPage() {
  const state = useCart()
  const hydrated = useHydrated()
  const { data: quote, isPending } = useQuote()
  const { data: site } = useSuspenseQuery(siteQuery())

  if (!hydrated) return <div className="min-h-[60vh]" />
  if (!state.lines.length)
    return (
      <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
        <Seed className="w-10 text-ink-mute" />
        <h1 className="mt-6 text-5xl">Shporta është bosh</h1>
        <p className="mt-4 text-ink-soft">Zbuloni kozmetikën, qirinjtë dhe dhuratat tona të bëra me dorë.</p>
        <Button asChild size="lg" className="mt-8">
          <Link to="/dyqani">Shko te dyqani</Link>
        </Button>
      </section>
    )

  return (
    <div className="mx-auto max-w-[1400px] px-5 pt-8 pb-10 md:px-8 md:pt-12">
      <h1 className="text-[2.8rem] leading-none md:text-[4rem]">Shporta</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
        <div>
          {quote && <FreeShippingBar quote={quote} className="rounded-2xl border-none" />}
          <CartLines quote={quote} loading={isPending} />
          <div className="mt-6 space-y-3 rounded-2xl border border-line p-5">
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" className="size-4 accent-[var(--blush-deep)]" checked={state.giftWrap} onChange={(e) => cart.patch({ giftWrap: e.target.checked })} />
              <Gift className="size-4 text-blush-deep" strokeWidth={1.6} />
              <span className="flex-1 font-medium">Paketim dhuratë me kartolinë</span>
              <span className="text-ink-soft tabular-nums">+{formatLek(site.settings.checkout.giftWrapPrice)}</span>
            </label>
            {state.giftWrap && (
              <Textarea
                value={state.giftMessage}
                onChange={(e) => cart.patch({ giftMessage: e.target.value.slice(0, 300) })}
                placeholder="Mesazhi për kartolinën (opsional)"
                rows={3}
                className="animate-fade-in rounded-xl"
              />
            )}
          </div>
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[1.6rem] bg-paper-2/70 p-6">
            <h2 className="font-display text-3xl">Përmbledhja</h2>
            <div className="mt-5">
              <Codes quote={quote} />
            </div>
            {quote && <Totals t={quote} shippingLabel={null} className="mt-6" />}
            <Button asChild size="lg" className="mt-6 w-full" disabled={quote?.hasErrors}>
              <Link to="/checkout">
                Vazhdo te arka <ArrowRight className="size-4" />
              </Link>
            </Button>
            {quote?.hasErrors && <p className="mt-3 text-center text-xs text-destructive">Rregulloni artikujt e shënuar para se të vazhdoni.</p>}
          </div>
          <Link to="/dyqani" className="mt-4 block text-center text-sm text-ink-soft underline-offset-4 hover:underline">
            ← Vazhdo blerjet
          </Link>
        </aside>
      </div>
    </div>
  )
}
