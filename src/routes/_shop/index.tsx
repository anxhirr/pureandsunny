import { Link, createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ArrowRight, Gift, HandHeart, Leaf, Truck, Wallet } from 'lucide-react'
import { Seed, SeedField } from '#/components/brand/seed'
import { Picture, type Img } from '#/components/shop/picture'
import { ProductCard } from '#/components/shop/product-card'
import { FadeIn, Reveal } from '#/components/shop/reveal'
import { GiftCardVisual } from '#/components/shop/gift-card-visual'
import { SmartLink } from '#/components/shop/smart-link'
import { Button } from '#/components/ui/button'
import { formatLek, formatWeekday, formatTime } from '#/lib/format'
import { homeQuery, siteQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'
import type { ProductCard as Card } from '#/server/services/catalog'

export const Route = createFileRoute('/_shop/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery()),
  head: () => ({
    ...seo({
      description:
        'Sapunë artizanalë, qirinj aromatikë, kozmetikë natyrale dhe dekor shtëpie, bërë me dorë. Dërgesë në Shqipëri, Kosovë dhe Maqedoni të Veriut — pagesë në dorëzim.',
      path: '/',
    }),
  }),
  component: Home,
})

function Home() {
  const { data: site } = useSuspenseQuery(siteQuery())
  const { data: home } = useSuspenseQuery(homeQuery())
  const s = site.settings
  const media = home.media as Record<string, Img>
  const img = (id: string | null | undefined) => (id ? media[id] : undefined)

  return (
    <>
      <Hero settings={s.hero} image={img(s.hero.image)} />
      <TrustBar freeOver={s.checkout.freeShippingOver} />

      {/* Categories */}
      <section className="mx-auto max-w-[1400px] px-5 pt-20 md:px-8 md:pt-28" aria-labelledby="cats-title">
        <SectionHead eyebrow="Koleksionet" title="Zgjidhni botën tuaj" id="cats-title" />
        <div className="mt-10 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {site.categories.map((c, i) => {
            const image = img(c.image)
            return (
              <FadeIn key={c.id} delay={i * 60}>
                <Link to="/kategoria/$slug" params={{ slug: c.slug }} className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-[1.4rem] bg-paper-2">
                    {image && (
                      <Picture
                        image={image}
                        alt={c.name}
                        sizes="(min-width: 1024px) 24vw, 48vw"
                        className="absolute inset-0"
                        imgClassName="transition-transform duration-[900ms] ease-[var(--ease-out)] group-hover:scale-[1.04]"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/5 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4 text-paper md:p-6">
                      <h3 className="font-display text-[1.6rem] leading-[1.05] md:text-[2.1rem]">{c.name}</h3>
                      <p className="mt-1.5 flex items-center gap-1.5 text-[0.78rem] font-medium tracking-wide text-paper/85">
                        {c.total} produkte
                        <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </p>
                    </div>
                  </div>
                </Link>
              </FadeIn>
            )
          })}
        </div>
      </section>

      <ProductRow
        eyebrow="Të preferuarat e klientëve"
        title="Më të shiturat"
        products={home.bestsellers}
        link={{ label: 'Shiko të gjitha', search: { koleksioni: 'me-te-shiturat' } }}
      />

      {s.seasonal.enabled && <Seasonal settings={s.seasonal} images={s.seasonal.images.map(img).filter((x): x is Img => !!x)} />}

      <ProductRow eyebrow="Sapo dolën nga punishtja" title="Të rejat" products={home.latest} link={{ label: 'Të gjitha të rejat', search: { koleksioni: 'te-rejat' } }} />

      <Story settings={s.story} image={img(s.story.image)} />

      {home.workshops.length > 0 && <WorkshopsTeaser workshops={home.workshops} media={media} />}

      <GiftCardBanner />

      {s.instagram.length > 0 && <InstagramGrid items={s.instagram} media={media} profile={s.social.instagram} aroma={s.social.instagramAroma} />}
    </>
  )
}

function SectionHead({ eyebrow, title, id, children }: { eyebrow: string; title: string; id?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="mt-2 text-[2.4rem] leading-[1.02] md:text-[3.4rem]">
          {title}
        </h2>
      </div>
      {children}
    </div>
  )
}

function Hero({ settings: h, image }: { settings: { eyebrow: string; title: string; subtitle: string; ctaLabel: string; ctaLink: string; imageAlt: string }; image?: Img }) {
  // Italicise the last two words of the title for an editorial accent.
  const words = h.title.split(' ')
  const head = words.slice(0, -2).join(' ')
  const tail = words.slice(-2).join(' ')
  return (
    <section className="relative overflow-hidden">
      <SeedField className="pointer-events-none absolute inset-0 z-10" />
      <div className="mx-auto grid max-w-[1400px] items-center gap-10 px-5 pt-8 pb-14 md:px-8 lg:min-h-[calc(100svh-7.5rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-12">
        <div className="relative z-20 max-w-2xl">
          <p className="eyebrow animate-fade-up">{h.eyebrow}</p>
          <h1 className="mt-5 animate-fade-up text-[3.1rem] leading-[0.98] tracking-[-0.01em] [animation-delay:80ms] sm:text-[4.2rem] xl:text-[5.6rem]">
            {head} <em className="text-blush-deep">{tail}</em>
          </h1>
          <p className="mt-6 max-w-lg animate-fade-up text-[1.05rem] leading-relaxed text-ink-soft [animation-delay:160ms]">{h.subtitle}</p>
          <div className="mt-9 flex animate-fade-up flex-wrap gap-3 [animation-delay:240ms]">
            <Button asChild size="lg">
              <SmartLink href={h.ctaLink || '/dyqani'}>
                {h.ctaLabel}
                <ArrowRight className="size-4" />
              </SmartLink>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/gift-cards">Dhuro një Gift Card</Link>
            </Button>
          </div>
        </div>
        <div className="relative">
          <Reveal className="relative aspect-[4/5] overflow-hidden rounded-[2rem] lg:aspect-[5/6]">
            {image ? (
              <Picture image={image} alt={h.imageAlt} sizes="(min-width: 1024px) 46vw, 100vw" priority className="absolute inset-0" />
            ) : (
              <div className="absolute inset-0 bg-blush-soft" />
            )}
          </Reveal>
          <div className="absolute -bottom-5 -left-3 z-20 flex animate-fade-up items-center gap-3 rounded-2xl bg-paper/95 px-4 py-3 shadow-[0_20px_50px_-25px_rgba(43,36,36,0.45)] backdrop-blur [animation-delay:500ms] md:-left-8">
            <span className="grid size-10 place-items-center rounded-full bg-blush-soft">
              <HandHeart className="size-5 text-blush-deep" strokeWidth={1.6} />
            </span>
            <div className="text-sm leading-tight">
              <p className="font-semibold">Bërë me dorë</p>
              <p className="text-ink-soft">në punishten tonë në Tiranë</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function TrustBar({ freeOver }: { freeOver: number }) {
  const items = [
    { icon: HandHeart, title: 'Handmade', text: 'Çdo copë e bërë me dorë' },
    { icon: Leaf, title: 'Përbërës natyralë', text: 'Vajra, argjila, bimë' },
    { icon: Wallet, title: 'Pagesë në dorëzim', text: 'Paguani kur ta merrni' },
    { icon: Truck, title: 'AL · XK · MK', text: freeOver ? `Falas mbi ${formatLek(freeOver)}` : 'Dërgesë e shpejtë' },
  ]
  return (
    <section aria-label="Pse Pure & Sunny" className="border-y border-line bg-paper-2/50">
      <ul className="mx-auto grid max-w-[1400px] grid-cols-2 gap-y-6 px-5 py-7 md:px-8 lg:grid-cols-4">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-3.5">
            <Icon className="size-6 shrink-0 text-blush-deep" strokeWidth={1.3} />
            <div className="leading-tight">
              <p className="text-[0.9rem] font-semibold">{title}</p>
              <p className="mt-0.5 text-[0.78rem] text-ink-soft">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ProductRow({
  eyebrow,
  title,
  products,
  link,
}: {
  eyebrow: string
  title: string
  products: Card[]
  link: { label: string; search: { koleksioni: 'te-rejat' | 'me-te-shiturat' } }
}) {
  if (!products.length) return null
  return (
    <section className="mx-auto max-w-[1400px] px-5 pt-20 md:px-8 md:pt-28">
      <SectionHead eyebrow={eyebrow} title={title}>
        <Link to="/dyqani" search={link.search} className="group flex items-center gap-1.5 text-sm font-semibold">
          {link.label}
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </SectionHead>
      {/* Horizontal scroll on mobile, grid on desktop */}
      <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 xl:grid-cols-4">
        {products.slice(0, 8).map((p, i) => (
          <FadeIn key={p.id} delay={(i % 4) * 50} className="w-[68vw] shrink-0 snap-start sm:w-[42vw] md:w-auto">
            <ProductCard product={p} />
          </FadeIn>
        ))}
      </div>
    </section>
  )
}

function Seasonal({ settings: s, images }: { settings: { eyebrow: string; title: string; text: string; link: string }; images: Img[] }) {
  return (
    <section className="relative mt-24 overflow-hidden bg-ink text-paper md:mt-32">
      <SeedField className="pointer-events-none absolute inset-0 opacity-40 [&_.seed]:text-paper/60" count={5} />
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-12 px-5 py-20 md:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:py-28">
        <FadeIn className="max-w-md">
          <p className="eyebrow !text-blush">{s.eyebrow}</p>
          <h2 className="mt-3 text-[2.6rem] leading-[1] text-paper md:text-[3.8rem]">{s.title}</h2>
          <p className="mt-5 leading-relaxed text-paper/75">{s.text}</p>
          <Button asChild size="lg" variant="blush" className="mt-8">
            <SmartLink href={s.link || '/dyqani'}>
              Zbulo koleksionin <ArrowRight className="size-4" />
            </SmartLink>
          </Button>
        </FadeIn>
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          {images.slice(0, 4).map((im, i) => (
            <Reveal key={im.id} className={i % 2 === 1 ? 'mt-10 md:mt-16' : ''}>
              <Picture image={im} sizes="(min-width: 1024px) 26vw, 48vw" className="aspect-[4/5] rounded-[1.4rem]" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

function Story({ settings: s, image }: { settings: { title: string; text: string }; image?: Img }) {
  return (
    <section className="mx-auto grid max-w-[1400px] items-center gap-12 px-5 pt-24 md:px-8 md:pt-32 lg:grid-cols-2 lg:gap-20">
      <Reveal className="order-last lg:order-first">
        {image ? (
          <Picture image={image} sizes="(min-width: 1024px) 46vw, 100vw" className="aspect-[4/5] rounded-[2rem] lg:aspect-[1/1]" />
        ) : (
          <div className="aspect-square rounded-[2rem] bg-blush-soft" />
        )}
      </Reveal>
      <FadeIn className="max-w-lg">
        <Seed className="w-8 text-blush-deep" />
        <p className="eyebrow mt-6">Historia jonë</p>
        <h2 className="mt-3 text-[2.5rem] leading-[1.02] md:text-[3.4rem]">{s.title}</h2>
        <p className="mt-6 text-[1.02rem] leading-[1.8] text-ink-soft">{s.text}</p>
        <Link to="/rreth-nesh" className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold">
          Njihuni me ne
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </FadeIn>
    </section>
  )
}

type WorkshopTeaser = { slug: string; title: string; summary: string | null; image: string | null; startsAt: string; price: number; capacity: number; taken: number }

function WorkshopsTeaser({ workshops, media }: { workshops: WorkshopTeaser[]; media: Record<string, Img> }) {
  return (
    <section className="mx-auto max-w-[1400px] px-5 pt-24 md:px-8 md:pt-32">
      <SectionHead eyebrow="Mësoni me ne" title="Workshops">
        <Link to="/workshops" className="group flex items-center gap-1.5 text-sm font-semibold">
          Të gjitha datat <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </SectionHead>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {workshops.map((w, i) => {
          const left = w.capacity - w.taken
          const im = w.image ? media[w.image] : undefined
          return (
            <FadeIn key={w.slug} delay={i * 60}>
              <Link to="/workshops/$slug" params={{ slug: w.slug }} className="group block overflow-hidden rounded-[1.4rem] border border-line bg-paper transition-colors hover:border-ink/25">
                <div className="aspect-[16/10] bg-blush-soft">{im && <Picture image={im} sizes="(min-width: 768px) 30vw, 100vw" className="size-full" />}</div>
                <div className="p-5">
                  <p className="text-xs font-semibold tracking-[0.1em] text-blush-deep uppercase">
                    {formatWeekday(w.startsAt)} · {formatTime(w.startsAt)}
                  </p>
                  <h3 className="mt-2 font-display text-2xl leading-tight">{w.title}</h3>
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="font-semibold">{formatLek(w.price)}</span>
                    <span className={left > 0 ? 'text-ink-soft' : 'font-semibold text-destructive'}>
                      {left > 0 ? `${left} vende të lira` : 'Sold out'}
                    </span>
                  </div>
                </div>
              </Link>
            </FadeIn>
          )
        })}
      </div>
    </section>
  )
}

function GiftCardBanner() {
  return (
    <section className="mx-auto max-w-[1400px] px-5 pt-24 md:px-8 md:pt-32">
      <FadeIn>
        <div className="relative overflow-hidden rounded-[2rem] bg-blush-soft px-6 py-14 md:px-16 md:py-20">
          <SeedField className="pointer-events-none absolute inset-0 opacity-70" count={4} />
          <div className="relative grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="eyebrow">Dhurata perfekte</p>
              <h2 className="mt-3 text-[2.4rem] leading-[1.02] md:text-[3.4rem]">
                Nuk e dini çfarë t'i dhuroni? <em className="text-blush-deep">Lërini të zgjedhin.</em>
              </h2>
              <p className="mt-5 max-w-md text-ink-soft">Gift Card dixhitale me kod, e vlefshme për gjithçka në dyqan. Me mesazhin tuaj personal.</p>
              <Button asChild size="lg" className="mt-8">
                <Link to="/gift-cards">
                  <Gift className="size-4" /> Bli një Gift Card
                </Link>
              </Button>
            </div>
            <GiftCardVisual />
          </div>
        </div>
      </FadeIn>
    </section>
  )
}

function InstagramGrid({
  items,
  media,
  profile,
  aroma,
}: {
  items: { image: string; link: string }[]
  media: Record<string, Img>
  profile: string
  aroma: string
}) {
  return (
    <section className="mx-auto max-w-[1400px] px-5 pt-24 md:px-8 md:pt-32">
      <div className="text-center">
        <p className="eyebrow">Na ndiqni</p>
        <h2 className="mt-2 text-[2.4rem] md:text-[3.2rem]">
          <a href={profile} target="_blank" rel="noreferrer" className="transition-colors hover:text-blush-deep">
            @pureandsunny
          </a>
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          dhe{' '}
          <a href={aroma} target="_blank" rel="noreferrer" className="font-semibold underline-offset-4 hover:underline">
            @pureandsunny.aromatherapy
          </a>
        </p>
      </div>
      <div className="mt-10 grid grid-cols-3 gap-2 md:grid-cols-4 md:gap-3 lg:grid-cols-8">
        {items.map((it, i) => {
          const im = media[it.image]
          if (!im) return null
          return (
            <a key={i} href={it.link || profile} target="_blank" rel="noreferrer" className="group relative block overflow-hidden rounded-xl" aria-label="Shiko në Instagram">
              <Picture image={im} sizes="(min-width: 1024px) 12vw, 33vw" className="aspect-square" imgClassName="transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-105" />
              <span className="absolute inset-0 bg-ink/0 transition-colors duration-200 group-hover:bg-ink/15" />
            </a>
          )
        })}
      </div>
    </section>
  )
}
