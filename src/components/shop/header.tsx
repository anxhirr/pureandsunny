import { Link, useRouterState } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { onCartAdd, useCartCount } from '#/hooks/use-cart'
import { useWishlist } from '#/hooks/use-wishlist'
import { siteQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'
import { Logo } from '../brand/logo'
import { Seed } from '../brand/seed'
import { Sheet, SheetContent, SheetTitle } from '../ui/sheet'
import { useCartDrawer } from './cart-drawer'
import { SmartLink } from './smart-link'
import { useSearch } from './search-dialog'

const NAV = [
  { to: '/dyqani', label: 'Dyqani', mega: true },
  { to: '/dyqani', search: { koleksioni: 'te-rejat' }, label: 'Të rejat' },
  { to: '/gift-cards', label: 'Gift Cards' },
  { to: '/workshops', label: 'Workshops' },
  { to: '/rreth-nesh', label: 'Rreth nesh' },
] as const

export function AnnouncementBar() {
  const { data } = useSuspenseQuery(siteQuery())
  const a = data.settings.announcement
  if (!a.enabled || !a.text) return null
  return (
    <div className="bg-ink px-4 py-2 text-center text-[0.72rem] font-medium tracking-[0.06em] text-paper">
      {a.link ? (
        <SmartLink href={a.link} className="underline-offset-4 hover:underline">
          {a.text}
        </SmartLink>
      ) : (
        a.text
      )}
    </div>
  )
}

export function Header() {
  const { data } = useSuspenseQuery(siteQuery())
  const cartCount = useCartCount()
  const wishCount = useWishlist().length
  const openCart = useCartDrawer((s) => s.setOpen)
  const openSearch = useSearch((s) => s.setOpen)
  const [mega, setMega] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [bump, setBump] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => onCartAdd(() => setBump((n) => n + 1)), [])
  useEffect(() => {
    setMega(false)
    setMobile(false)
  }, [pathname])

  const hover = (open: boolean) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMega(open), open ? 90 : 160)
  }
  const cats = data.categories

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300',
        scrolled || mega ? 'border-line bg-paper/92 shadow-[0_1px_0_rgba(43,36,36,0.02)] backdrop-blur-md' : 'border-transparent bg-paper',
      )}
      onMouseLeave={() => hover(false)}
    >
      <div className="mx-auto grid h-16 max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 md:h-20 md:px-8">
        {/* Left: nav (desktop) / menu button (mobile) */}
        <nav className="flex items-center gap-1" aria-label="Kryesore">
          <button
            type="button"
            className="-ml-2 grid size-10 place-items-center rounded-full hover:bg-ink/5 lg:hidden"
            onClick={() => setMobile(true)}
            aria-label="Hap menunë"
          >
            <Menu className="size-5" strokeWidth={1.6} />
          </button>
          <ul className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) => (
              <li key={n.label} onMouseEnter={() => ('mega' in n ? hover(true) : hover(false))}>
                {'mega' in n ? (
                  <button
                    type="button"
                    aria-expanded={mega}
                    aria-controls="mega-menu"
                    onClick={() => setMega((m) => !m)}
                    className="rounded-full px-3.5 py-2 text-[0.84rem] font-medium whitespace-nowrap text-ink transition-colors hover:bg-ink/5"
                  >
                    {n.label}
                  </button>
                ) : (
                  <Link
                    to={n.to}
                    search={'search' in n ? n.search : undefined}
                    className="rounded-full px-3.5 py-2 text-[0.84rem] font-medium whitespace-nowrap text-ink transition-colors hover:bg-ink/5"
                    activeProps={{ className: 'bg-ink/5' }}
                    activeOptions={{ includeSearch: true }}
                  >
                    {n.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <Link to="/" aria-label="Pure & Sunny — kryefaqja" className="justify-self-center" onMouseEnter={() => hover(false)}>
          <Logo priority className="w-[118px] md:w-[150px]" />
        </Link>

        <div className="flex items-center justify-end gap-0.5" onMouseEnter={() => hover(false)}>
          <IconButton label="Kërko (⌘K)" onClick={() => openSearch(true)}>
            <Search className="size-[1.15rem]" strokeWidth={1.6} />
          </IconButton>
          <Link
            to="/te-preferuarat"
            aria-label={`Të preferuarat (${wishCount})`}
            className="relative hidden size-10 place-items-center rounded-full hover:bg-ink/5 sm:grid"
          >
            <Heart className="size-[1.15rem]" strokeWidth={1.6} />
            {wishCount > 0 && <Dot n={wishCount} />}
          </Link>
          <IconButton label={`Shporta (${cartCount} artikuj)`} onClick={() => openCart(true)}>
            <ShoppingBag className="size-[1.15rem]" strokeWidth={1.6} />
            {cartCount > 0 && <Dot n={cartCount} key={bump} bump={bump > 0} />}
          </IconButton>
        </div>
      </div>

      {/* Mega menu */}
      <div
        id="mega-menu"
        onMouseEnter={() => hover(true)}
        className={cn(
          'absolute inset-x-0 top-full hidden border-b border-line bg-paper/97 backdrop-blur-md transition-[opacity,transform,visibility] duration-200 ease-[var(--ease-out)] lg:block',
          mega ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0',
        )}
      >
        <div className="mx-auto grid max-w-[1400px] grid-cols-[repeat(4,1fr)_1.1fr] gap-10 px-8 pt-8 pb-10">
          {cats.map((c) => (
            <div key={c.id}>
              <Link
                to="/kategoria/$slug"
                params={{ slug: c.slug }}
                className="font-display text-[1.45rem] text-ink transition-colors hover:text-blush-deep"
              >
                {c.name}
              </Link>
              <ul className="mt-3 space-y-1.5">
                {c.children.map((ch) => (
                  <li key={ch.id}>
                    <Link
                      to="/kategoria/$slug"
                      params={{ slug: ch.slug }}
                      className="text-[0.85rem] text-ink-soft transition-colors hover:text-ink"
                    >
                      {ch.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="flex flex-col justify-between rounded-2xl bg-blush-soft p-6">
            <Seed className="w-7 text-blush-deep" />
            <div>
              <p className="font-display text-2xl leading-tight">Personalizo dhuratën tënde</p>
              <p className="mt-2 text-sm text-ink-soft">Zgjidh aromën, etiketën me emër dhe paketimin.</p>
              <Link to="/dyqani" search={{ koleksioni: 'me-te-shiturat' }} className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
                Më të shiturat →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile nav */}
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" className="w-[88vw] max-w-sm gap-0 border-line bg-paper p-0 [&>button]:hidden">
          <SheetTitle className="sr-only">Menuja</SheetTitle>
          <div className="flex h-16 items-center justify-between border-b border-line px-5">
            <Logo className="w-[108px]" />
            <button type="button" onClick={() => setMobile(false)} className="grid size-10 place-items-center rounded-full hover:bg-ink/5" aria-label="Mbyll menunë">
              <X className="size-5" strokeWidth={1.6} />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-5 py-6" aria-label="Menuja mobile">
            <Link to="/dyqani" className="block py-2 font-display text-3xl">
              Të gjitha produktet
            </Link>
            {cats.map((c) => (
              <details key={c.id} className="group border-b border-line py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-display text-2xl">
                  {c.name}
                  <span className="text-xl text-ink-mute transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <ul className="space-y-0.5 pb-3 pl-1">
                  <li>
                    <Link to="/kategoria/$slug" params={{ slug: c.slug }} className="block py-1.5 text-sm font-semibold">
                      Shiko të gjitha
                    </Link>
                  </li>
                  {c.children.map((ch) => (
                    <li key={ch.id}>
                      <Link to="/kategoria/$slug" params={{ slug: ch.slug }} className="block py-1.5 text-sm text-ink-soft">
                        {ch.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
            <ul className="mt-6 space-y-1">
              {[
                ['/dyqani?koleksioni=te-rejat', 'Të rejat'],
                ['/dyqani?koleksioni=me-te-shiturat', 'Më të shiturat'],
                ['/dyqani?koleksioni=oferta', 'Oferta'],
                ['/gift-cards', 'Gift Cards'],
                ['/workshops', 'Workshops'],
                ['/te-preferuarat', 'Të preferuarat'],
                ['/gjurmo-porosine', 'Gjurmo porosinë'],
                ['/rreth-nesh', 'Rreth nesh'],
                ['/kontakt', 'Kontakt'],
              ].map(([href, label]) => (
                <li key={href}>
                  <SmartLink href={href!} onClick={() => setMobile(false)} className="block py-2 text-[0.95rem] text-ink-soft hover:text-ink">
                    {label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  )
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="relative grid size-10 place-items-center rounded-full transition-colors hover:bg-ink/5">
      {children}
    </button>
  )
}

function Dot({ n, bump }: { n: number; bump?: boolean }) {
  return (
    <span
      className={cn(
        'absolute top-1 right-0.5 grid h-[1.05rem] min-w-[1.05rem] place-items-center rounded-full bg-blush px-1 text-[0.62rem] font-bold text-ink tabular-nums',
        bump && 'bump',
      )}
    >
      {n > 99 ? '99+' : n}
    </span>
  )
}
