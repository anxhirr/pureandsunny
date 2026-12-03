import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useMutation, useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { ChevronRight, HandHeart, Leaf, Truck, Wallet } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Gallery } from '#/components/shop/gallery'
import { ProductCard } from '#/components/shop/product-card'
import { QuantityStepper } from '#/components/shop/cart-drawer'
import { Price } from '#/components/shop/price'
import { FadeIn } from '#/components/shop/reveal'
import { Stars } from '#/components/shop/stars'
import { WishButton } from '#/components/shop/wish-button'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '#/components/ui/accordion'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import { cart } from '#/hooks/use-cart'
import { ApiError, api, unwrap, type Ok } from '#/lib/api'
import { formatDate, formatLek } from '#/lib/format'
import { productQuery, shippingZonesQuery, siteQuery } from '#/lib/queries'
import { SITE_URL, jsonLd, seo } from '#/lib/seo'
import { cn } from '#/lib/utils'


type ProductDetail = Ok<Awaited<ReturnType<(typeof api.products)[':slug']['$get']>>>

export const Route = createFileRoute('/_shop/produkt/$slug')({
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(productQuery(params.slug)).catch((e) => {
      if (e instanceof ApiError && e.status === 404) throw notFound()
      throw e
    })
    void context.queryClient.prefetchQuery(shippingZonesQuery())
    return p
  },
  head: ({ loaderData: p }) => {
    if (!p) return {}
    const s = seo({
      title: p.seoTitle || p.name,
      description: p.seoDescription || p.shortDescription || p.description?.slice(0, 160) || undefined,
      image: p.images[0]?.id,
      path: `/produkt/${p.slug}`,
      type: 'product',
    })
    return {
      ...s,
      scripts: [
        jsonLd({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: p.name,
          description: p.shortDescription ?? p.description ?? undefined,
          sku: p.sku ?? String(p.id),
          image: p.images.map((i) => `${SITE_URL}/uploads/${i.id}/1440.webp`),
          brand: { '@type': 'Brand', name: 'Pure & Sunny' },
          ...(p.price > 0 && {
            offers: {
              '@type': 'Offer',
              priceCurrency: 'ALL',
              price: p.price,
              availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
              url: `${SITE_URL}/produkt/${p.slug}`,
            },
          }),
          ...(p.rating && { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating.average, reviewCount: p.rating.count } }),
        }),
        jsonLd({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            ...p.breadcrumbs.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.name, item: `${SITE_URL}/kategoria/${b.slug}` })),
            { '@type': 'ListItem', position: p.breadcrumbs.length + 1, name: p.name },
          ],
        }),
      ],
    }
  },
  component: ProductPage,
})

function ProductPage() {
  const { slug } = Route.useParams()
  const { data: p } = useSuspenseQuery(productQuery(slug))
  return (
    <div key={p.id}>
      <div className="mx-auto max-w-[1400px] px-5 pt-6 md:px-8 md:pt-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-ink-mute">
          <Link to="/" className="hover:text-ink">
            Kryefaqja
          </Link>
          {p.breadcrumbs.map((b) => (
            <span key={b.slug} className="flex items-center gap-1">
              <ChevronRight className="size-3" />
              <Link to="/kategoria/$slug" params={{ slug: b.slug }} className="hover:text-ink">
                {b.name}
              </Link>
            </span>
          ))}
        </nav>
        <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <Gallery images={p.images} name={p.name} />
          <BuyBox product={p} />
        </div>
      </div>
      <Reviews product={p} />
      {p.related.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-5 pt-24 md:px-8">
          <p className="eyebrow">Mund t'ju pëlqejë</p>
          <h2 className="mt-2 text-[2.2rem] md:text-[3rem]">Plotësojeni me…</h2>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {p.related.map((r, i) => (
              <FadeIn key={r.id} delay={i * 50}>
                <ProductCard product={r} />
              </FadeIn>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

type Selection = Record<string, number | string>

function BuyBox({ product: p }: { product: ProductDetail }) {
  const { data: site } = useSuspenseQuery(siteQuery())
  const [sel, setSel] = useState<Selection>(() => {
    // Preselect the first value of required select groups so the price is complete.
    const init: Selection = {}
    for (const g of p.optionGroups) if (g.type === 'select' && g.required && g.values[0]) init[g.id] = g.values[0].id
    return init
  })
  const [qty, setQty] = useState(1)
  const [errors, setErrors] = useState<Record<number, string>>({})
  const buttonRef = useRef<HTMLDivElement>(null)
  const [showSticky, setShowSticky] = useState(false)

  useEffect(() => {
    const el = buttonRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setShowSticky(!e!.isIntersecting && e!.boundingClientRect.top < 0), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const unitPrice = useMemo(() => {
    let price = p.price
    for (const g of p.optionGroups) {
      const v = sel[g.id]
      if (v == null || v === '') continue
      if (g.type === 'select') price += g.values.find((x) => x.id === v)?.priceDelta ?? 0
      else price += g.priceDelta
    }
    return price
  }, [p, sel])

  const purchasable = p.inStock && p.price > 0
  const maxQty = p.stock ?? 99

  const add = () => {
    const errs: Record<number, string> = {}
    for (const g of p.optionGroups) {
      const v = sel[g.id]
      if (g.required && (v == null || v === '')) errs[g.id] = g.type === 'text' ? 'Plotësoni tekstin' : `Zgjidhni ${g.name.toLowerCase()}`
    }
    setErrors(errs)
    if (Object.keys(errs).length) return
    const options: Selection = {}
    for (const [k, v] of Object.entries(sel)) if (v !== '' && v != null) options[k] = typeof v === 'string' ? v.trim() : v
    cart.add({ kind: 'product', productId: p.id, quantity: qty, options })
    toast.success(`${p.name} u shtua në shportë`)
  }

  const labelGroup = p.optionGroups.find((g) => g.type === 'text')
  const labelText = labelGroup ? String(sel[labelGroup.id] ?? '') : ''

  return (
    <div className="lg:sticky lg:top-28 lg:self-start">
      {p.isNew && <p className="eyebrow !text-blush-deep">E re</p>}
      <h1 className="mt-2 text-[2.6rem] leading-[1.02] md:text-[3.4rem]">{p.name}</h1>
      {p.rating && (
        <a href="#vleresimet" className="mt-3 inline-flex items-center gap-2 text-sm text-ink-soft hover:text-ink">
          <Stars value={p.rating.average} /> {p.rating.average.toFixed(1)} · {p.rating.count} vlerësime
        </a>
      )}
      <div className="mt-5 flex items-baseline gap-3">
        <Price price={unitPrice} compareAt={p.compareAtPrice ? p.compareAtPrice + (unitPrice - p.price) : null} className="text-2xl font-semibold" />
        {p.inStock && p.stock != null && p.stock <= 5 && <span className="text-xs font-semibold text-blush-deep">Vetëm {p.stock} të mbetura</span>}
      </div>
      {p.shortDescription && <p className="mt-5 max-w-lg text-[1.02rem] leading-relaxed text-ink-soft">{p.shortDescription}</p>}

      {/* Options */}
      <div className="mt-8 space-y-6">
        {p.optionGroups.map((g) => (
          <fieldset key={g.id}>
            <legend className="mb-2.5 flex w-full items-baseline justify-between text-sm">
              <span className="font-semibold">
                {g.name}
                {!g.required && <span className="font-normal text-ink-mute"> · opsionale</span>}
              </span>
              {g.type === 'text' && g.priceDelta > 0 && <span className="text-xs text-ink-soft">+{formatLek(g.priceDelta)}</span>}
            </legend>
            {g.type === 'select' ? (
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {g.values.map((v) => {
                  const active = sel[g.id] === v.id
                  return (
                    <button
                      key={v.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setSel((s) => {
                          const next = { ...s }
                          if (active && !g.required) delete next[g.id]
                          else next[g.id] = v.id
                          return next
                        })
                        setErrors((e) => ({ ...e, [g.id]: '' }))
                      }}
                      className={cn(
                        'rounded-full border px-4 py-2 text-[0.85rem] transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97]',
                        active ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40',
                      )}
                    >
                      {v.label}
                      {v.priceDelta !== 0 && (
                        <span className={cn('ml-1.5 text-[0.75rem]', active ? 'text-paper/70' : 'text-ink-mute')}>
                          {v.priceDelta > 0 ? '+' : '−'}
                          {formatLek(Math.abs(v.priceDelta))}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div>
                <Input
                  value={String(sel[g.id] ?? '')}
                  maxLength={g.maxLength ?? 40}
                  placeholder="p.sh. Për Anën, me dashuri"
                  aria-invalid={!!errors[g.id]}
                  onChange={(e) => {
                    const v = e.target.value
                    setSel((s) => ({ ...s, [g.id]: v }))
                    setErrors((er) => ({ ...er, [g.id]: '' }))
                  }}
                  className="h-12 rounded-xl"
                />
                <p className="mt-1.5 text-right text-[0.7rem] text-ink-mute tabular-nums">
                  {String(sel[g.id] ?? '').length}/{g.maxLength ?? 40}
                </p>
              </div>
            )}
            {errors[g.id] && <p className="mt-1.5 text-xs font-medium text-destructive">{errors[g.id]}</p>}
          </fieldset>
        ))}
        {labelGroup && labelText.trim() && <LabelPreview text={labelText} />}
      </div>

      <div ref={buttonRef} className="mt-8 flex gap-3">
        {purchasable && <QuantityStepper size="lg" value={qty} max={maxQty} onChange={(n) => setQty(Math.max(1, Math.min(maxQty, n)))} />}
        <Button size="lg" className="h-12 flex-1" disabled={!purchasable} onClick={add}>
          {!p.inStock ? 'Mbaroi nga stoku' : p.price <= 0 ? 'Çmimi së shpejti' : `Shto në shportë · ${formatLek(unitPrice * qty)}`}
        </Button>
        <WishButton productId={p.id} name={p.name} className="size-12 border border-ink/15 bg-transparent" />
      </div>
      {!purchasable && (
        <a
          href={`https://wa.me/${site.settings.business.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Përshëndetje! Jam i/e interesuar për: ${p.name}`)}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-block text-sm font-semibold underline underline-offset-4"
        >
          Na pyesni në WhatsApp për këtë produkt →
        </a>
      )}

      <ul className="mt-7 grid grid-cols-2 gap-3 text-[0.8rem]">
        {[
          [Wallet, 'Pagesë në dorëzim'],
          [Truck, 'Dërgesë në AL · XK · MK'],
          [HandHeart, 'Bërë me dorë'],
          [Leaf, 'Përbërës natyralë'],
        ].map(([Icon, label]) => {
          const I = Icon as typeof Wallet
          return (
            <li key={label as string} className="flex items-center gap-2 text-ink-soft">
              <I className="size-4 text-blush-deep" strokeWidth={1.5} /> {label as string}
            </li>
          )
        })}
      </ul>

      <Details product={p} />

      {/* Mobile sticky add-to-cart */}
      {purchasable && (
        <div
          className={cn(
            'fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md transition-transform duration-300 ease-[var(--ease-out)] lg:hidden',
            showSticky ? 'translate-y-0' : 'translate-y-full',
          )}
          aria-hidden={!showSticky}
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-lg leading-tight">{p.name}</p>
              <p className="text-sm font-semibold tabular-nums">{formatLek(unitPrice)}</p>
            </div>
            <Button tabIndex={showSticky ? 0 : -1} onClick={add}>
              Shto në shportë
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function LabelPreview({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-paper-2 p-4" aria-label="Parapamja e etiketës">
      <div className="grid h-16 w-28 shrink-0 place-items-center rounded-[50%] border border-ink/20 bg-paper px-3 text-center shadow-[inset_0_0_0_3px_var(--paper),inset_0_0_0_4px_rgba(43,36,36,0.15)]">
        <span className="line-clamp-2 font-display text-[0.95rem] leading-tight italic">{text}</span>
      </div>
      <p className="text-xs leading-relaxed text-ink-soft">Kështu do të duket etiketa juaj. E shkruajmë me dorë ose e printojmë, sipas produktit.</p>
    </div>
  )
}

function Details({ product: p }: { product: ProductDetail }) {
  const { data: zones } = useQuery(shippingZonesQuery())
  const { data: site } = useSuspenseQuery(siteQuery())
  const free = site.settings.checkout.freeShippingOver
  const items = [
    p.description && { id: 'pershkrimi', title: 'Përshkrimi', body: <Paragraphs text={p.description} /> },
    p.ingredients && { id: 'perberesit', title: 'Përbërësit', body: <Paragraphs text={p.ingredients} /> },
    p.howToUse && { id: 'perdorimi', title: 'Si përdoret', body: <Paragraphs text={p.howToUse} /> },
    (p.skinTypes.length > 0 || p.scentNotes) && {
      id: 'per-kend',
      title: p.skinTypes.length ? 'Për kë është' : 'Aroma',
      body: (
        <div className="space-y-3">
          {p.skinTypes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {p.skinTypes.map((t) => (
                <span key={t} className="rounded-full bg-blush-soft px-3 py-1 text-xs font-medium">
                  {t}
                </span>
              ))}
            </div>
          )}
          {p.scentNotes && <p>{p.scentNotes}</p>}
        </div>
      ),
    },
    {
      id: 'dergesa',
      title: 'Dërgesa & kthimi',
      body: (
        <div className="space-y-3">
          {zones && (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {zones.map((z) => (
                <li key={z.name} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <span>
                    {z.name}
                    {z.etaText && <span className="block text-xs text-ink-mute">{z.etaText}</span>}
                  </span>
                  <span className="text-right font-semibold tabular-nums">
                    {formatLek(z.rate)}
                    {(z.freeOver ?? free) > 0 && <span className="block text-[0.7rem] font-normal text-ink-mute">falas mbi {formatLek(z.freeOver ?? free)}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p>
            Paguani me para në dorë kur ta merrni porosinë. Produktet e personalizuara nuk kthehen.{' '}
            <Link to="/info/$slug" params={{ slug: 'kthimet' }} className="underline underline-offset-4">
              Politika e kthimit
            </Link>
          </p>
        </div>
      ),
    },
  ].filter(Boolean) as { id: string; title: string; body: React.ReactNode }[]

  return (
    <Accordion type="multiple" defaultValue={[items[0]!.id]} className="mt-10 border-t border-line">
      {items.map((i) => (
        <AccordionItem key={i.id} value={i.id} className="border-line">
          <AccordionTrigger className="py-5 font-display text-xl font-normal hover:no-underline">{i.title}</AccordionTrigger>
          <AccordionContent className="pb-6 text-[0.95rem] leading-relaxed text-ink-soft">{i.body}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

function Paragraphs({ text }: { text: string }) {
  return (
    <div className="space-y-3">
      {text.split(/\n{2,}/).map((para, i) =>
        /^\s*[-•]/m.test(para) ? (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {para
              .split('\n')
              .filter((l) => l.trim())
              .map((l, j) => (
                <li key={j}>{l.replace(/^\s*[-•]\s*/, '')}</li>
              ))}
          </ul>
        ) : (
          <p key={i} className="whitespace-pre-line">
            {para}
          </p>
        ),
      )}
    </div>
  )
}

function Reviews({ product: p }: { product: ProductDetail }) {
  const [open, setOpen] = useState(false)
  return (
    <section id="vleresimet" className="mx-auto max-w-[1400px] scroll-mt-28 px-5 pt-24 md:px-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div>
          <p className="eyebrow">Vlerësimet</p>
          <h2 className="mt-2 text-[2.2rem] md:text-[3rem]">Çfarë thonë klientët</h2>
          {p.rating ? (
            <div className="mt-5 flex items-center gap-3">
              <span className="font-display text-5xl">{p.rating.average.toFixed(1)}</span>
              <div>
                <Stars value={p.rating.average} size={16} />
                <p className="mt-1 text-xs text-ink-soft">{p.rating.count} vlerësime</p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-ink-soft">Ende pa vlerësime. Bëhuni i/e pari që e vlerëson!</p>
          )}
          <Button variant="outline" className="mt-6" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? 'Mbyll' : 'Shkruaj një vlerësim'}
          </Button>
        </div>
        <div>
          {open && <ReviewForm productId={p.id} onDone={() => setOpen(false)} />}
          {p.reviews.length > 0 && (
            <ul className="divide-y divide-line">
              {p.reviews.map((r) => (
                <li key={r.id} className="py-6 first:pt-0">
                  <div className="flex items-center justify-between gap-3">
                    <Stars value={r.rating} />
                    <time className="text-xs text-ink-mute">{formatDate(r.createdAt)}</time>
                  </div>
                  <p className="mt-3 leading-relaxed">{r.body}</p>
                  <p className="mt-2 text-sm font-semibold">{r.name}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

function ReviewForm({ productId, onDone }: { productId: number; onDone: () => void }) {
  const [rating, setRating] = useState(5)
  const [hover, setHover] = useState(0)
  const m = useMutation({
    mutationFn: (json: { name: string; rating: number; body: string; website?: string }) =>
      unwrap(api.products[':id'].reviews.$post({ param: { id: String(productId) }, json })),
    onSuccess: () => {
      toast.success('Faleminderit! Vlerësimi do të shfaqet pasi ta shqyrtojmë.')
      onDone()
    },
  })
  return (
    <form
      className="mb-10 space-y-4 rounded-2xl border border-line p-5 md:p-6"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        m.mutate({ name: String(f.get('name')), body: String(f.get('body')), rating, website: String(f.get('website') ?? '') || undefined })
      }}
    >
      <div>
        <p className="mb-2 text-sm font-semibold">Vlerësimi juaj</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Yjet" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} yje`}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="text-2xl leading-none transition-transform duration-150 active:scale-90"
            >
              <span className={n <= (hover || rating) ? 'text-blush-deep' : 'text-seed'}>★</span>
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Emri</span>
        <Input name="name" required maxLength={80} className="h-11 rounded-xl" autoComplete="given-name" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Përshtypja juaj</span>
        <Textarea name="body" required minLength={10} maxLength={1500} rows={4} className="rounded-xl" />
      </label>
      {/* Honeypot: hidden from people, bots fill it */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {m.error && <p className="text-sm font-medium text-destructive">{m.error.message}</p>}
      <Button type="submit" disabled={m.isPending}>
        {m.isPending ? 'Po dërgohet…' : 'Dërgo vlerësimin'}
      </Button>
    </form>
  )
}
