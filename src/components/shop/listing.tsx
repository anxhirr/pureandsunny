import { Link, useNavigate } from '@tanstack/react-router'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { ChevronRight, SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'
import { productsQuery, siteQuery } from '#/lib/queries'
import { formatLek } from '#/lib/format'
import { cn } from '#/lib/utils'
import { SORTS, type ProductFilters } from '#/shared/schemas'
import { Seed } from '../brand/seed'
import { Button } from '../ui/button'
import { Sheet, SheetContent, SheetTitle } from '../ui/sheet'
import { Switch } from '../ui/switch'
import { ProductGrid } from './product-card'

export const SORT_LABEL: Record<(typeof SORTS)[number], string> = {
  'te-rejat': 'Më të rejat',
  'me-te-shiturat': 'Më të shiturat',
  'cmimi-rrites': 'Çmimi: nga i ulëti',
  'cmimi-zbrites': 'Çmimi: nga i larti',
}
const COLLECTIONS = [
  ['te-rejat', 'Të rejat'],
  ['me-te-shiturat', 'Më të shiturat'],
  ['oferta', 'Oferta'],
] as const
const PRICE_BUCKETS = [
  { label: 'Deri 1 000 L', max: 1000 },
  { label: '1 000 – 2 500 L', min: 1000, max: 2500 },
  { label: '2 500 – 5 000 L', min: 2500, max: 5000 },
  { label: 'Mbi 5 000 L', min: 5000 },
] as const
const SKIN_TYPES = ['Të gjitha tipet', 'Normale', 'E thatë', 'E yndyrshme', 'Mikse', 'E ndjeshme', 'Me prirje akneike', 'E pjekur', 'Me hiperpigmentim']

type Props = {
  /** Fixed category (from /kategoria/$slug); undefined on /dyqani. */
  category?: string
  search: ProductFilters
  title: string
  description?: string | null
  crumbs?: { name: string; slug?: string }[]
}

export function Listing({ category, search, title, description, crumbs }: Props) {
  const navigate = useNavigate()
  const filters = { ...search, kategoria: category ?? search.kategoria }
  const { data, isFetching } = useQuery({ ...productsQuery(filters) })
  const { data: site } = useSuspenseQuery(siteQuery())
  const [open, setOpen] = useState(false)

  const set = (patch: Partial<ProductFilters>, opts: { keepPage?: boolean } = {}) =>
    navigate({
      to: '.',
      search: ((prev: ProductFilters) => ({ ...prev, ...patch, faqe: opts.keepPage ? patch.faqe : undefined })) as never,
      replace: true,
      resetScroll: false,
    })

  const root = category ? site.categories.find((c) => c.slug === category || c.children.some((ch) => ch.slug === category)) : undefined
  const chips = category ? (root?.children ?? []) : site.categories
  const isCosmetics = root?.slug === 'kozmetike-artizanale'
  const activeCount = [search.koleksioni, search.min ?? search.max, search.stok, search.lekura, !category && search.kategoria].filter(Boolean).length

  return (
    <div className="mx-auto max-w-[1400px] px-5 pt-8 pb-10 md:px-8 md:pt-12">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-ink-mute">
        <Link to="/" className="hover:text-ink">
          Kryefaqja
        </Link>
        {(crumbs ?? [{ name: 'Dyqani' }]).map((c) => (
          <span key={c.name} className="flex items-center gap-1">
            <ChevronRight className="size-3" />
            {c.slug ? (
              <Link to="/kategoria/$slug" params={{ slug: c.slug }} className="hover:text-ink">
                {c.name}
              </Link>
            ) : (
              <span className="text-ink-soft" aria-current="page">
                {c.name}
              </span>
            )}
          </span>
        ))}
      </nav>

      <header className="mt-6 max-w-3xl">
        <h1 className="text-[2.8rem] leading-[1] md:text-[4.2rem]">{title}</h1>
        {description && <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">{description}</p>}
      </header>

      {chips.length > 0 && (
        <div className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {category && root && (
            <Chip active={category === root.slug} to={root.slug}>
              Të gjitha
            </Chip>
          )}
          {chips.map((c) => (
            <Chip key={c.id} to={c.slug} active={category === c.slug} count={'total' in c ? (c.total as number) : c.count}>
              {c.name}
            </Chip>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div className="sticky top-16 z-30 -mx-5 mt-8 flex items-center justify-between gap-3 border-y border-line bg-paper/92 px-5 py-3 backdrop-blur-md md:top-20 md:mx-0 md:rounded-full md:border md:px-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-2">
            <SlidersHorizontal className="size-4" /> Filtrat
            {activeCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-ink text-[0.65rem] text-paper">{activeCount}</span>}
          </Button>
          <div className="hidden gap-1.5 md:flex">
            {COLLECTIONS.map(([v, l]) => (
              <button
                key={v}
                type="button"
                onClick={() => set({ koleksioni: search.koleksioni === v ? undefined : v })}
                aria-pressed={search.koleksioni === v}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-[0.8rem] font-medium transition-colors',
                  search.koleksioni === v ? 'bg-ink text-paper' : 'hover:bg-ink/5',
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={cn('hidden text-xs text-ink-mute tabular-nums sm:inline', isFetching && 'opacity-50')}>
            {data ? `${data.total} produkte` : ''}
          </span>
          <label className="relative">
            <span className="sr-only">Rendit sipas</span>
            <select
              value={search.rendit ?? 'te-rejat'}
              onChange={(e) => set({ rendit: e.target.value === 'te-rejat' ? undefined : (e.target.value as ProductFilters['rendit']) })}
              className="h-9 cursor-pointer appearance-none rounded-full border border-ink/15 bg-paper pr-8 pl-4 text-[0.8rem] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {SORT_LABEL[s]}
                </option>
              ))}
            </select>
            <ChevronRight className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 rotate-90 text-ink-mute" />
          </label>
        </div>
      </div>

      <ActiveFilters search={search} category={category} onChange={set} />

      <div className={cn('mt-8 transition-opacity duration-200', isFetching && 'opacity-60')}>
        {!data ? (
          <GridSkeleton />
        ) : data.items.length ? (
          <>
            <ProductGrid products={data.items} />
            {data.page < data.pageCount && (
              <div className="mt-14 flex flex-col items-center gap-3">
                <p className="text-xs text-ink-mute tabular-nums">
                  Po shihni {data.items.length} nga {data.total}
                </p>
                <div className="h-0.5 w-40 overflow-hidden rounded-full bg-line">
                  <div className="h-full bg-ink" style={{ width: `${(data.items.length / data.total) * 100}%` }} />
                </div>
                <Button variant="outline" size="lg" className="mt-2" disabled={isFetching} onClick={() => set({ faqe: data.page + 1 }, { keepPage: true })}>
                  Shfaq më shumë
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center py-24 text-center">
            <Seed className="w-9 text-ink-mute" />
            <p className="mt-5 font-display text-3xl">Asnjë produkt këtu</p>
            <p className="mt-2 text-sm text-ink-soft">Provoni të hiqni disa filtra ose shikoni gjithë dyqanin.</p>
            <Button asChild variant="outline" className="mt-6">
              <Link to="/dyqani">Shiko gjithë dyqanin</Link>
            </Button>
          </div>
        )}
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[90vw] max-w-sm gap-0 border-line bg-paper p-0 [&>button]:hidden">
          <div className="flex h-16 items-center justify-between border-b border-line px-6">
            <SheetTitle className="font-display text-2xl font-normal">Filtrat</SheetTitle>
            <button type="button" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full hover:bg-ink/5" aria-label="Mbyll filtrat">
              <X className="size-5" strokeWidth={1.6} />
            </button>
          </div>
          <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
            {!category && (
              <FilterGroup title="Kategoria">
                {site.categories.map((c) => (
                  <Option key={c.id} active={search.kategoria === c.slug} onClick={() => set({ kategoria: search.kategoria === c.slug ? undefined : c.slug })}>
                    {c.name}
                  </Option>
                ))}
              </FilterGroup>
            )}
            <FilterGroup title="Koleksioni">
              {COLLECTIONS.map(([v, l]) => (
                <Option key={v} active={search.koleksioni === v} onClick={() => set({ koleksioni: search.koleksioni === v ? undefined : v })}>
                  {l}
                </Option>
              ))}
            </FilterGroup>
            <FilterGroup title="Çmimi">
              {PRICE_BUCKETS.map((b) => {
                const min = 'min' in b ? b.min : undefined
                const max = 'max' in b ? b.max : undefined
                const active = search.min === min && search.max === max
                return (
                  <Option key={b.label} active={active} onClick={() => set(active ? { min: undefined, max: undefined } : { min, max })}>
                    {b.label}
                  </Option>
                )
              })}
            </FilterGroup>
            {(isCosmetics || search.lekura) && (
              <FilterGroup title="Tipi i lëkurës">
                {SKIN_TYPES.map((t) => (
                  <Option key={t} active={search.lekura === t} onClick={() => set({ lekura: search.lekura === t ? undefined : t })}>
                    {t}
                  </Option>
                ))}
              </FilterGroup>
            )}
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-line px-4 py-3.5">
              <span className="text-sm font-medium">Vetëm në stok</span>
              <Switch checked={!!search.stok} onCheckedChange={(v) => set({ stok: v || undefined })} />
            </label>
          </div>
          <div className="flex gap-3 border-t border-line px-6 py-4">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => set({ koleksioni: undefined, min: undefined, max: undefined, stok: undefined, lekura: undefined, kategoria: undefined })}
            >
              Pastro
            </Button>
            <Button className="flex-1" onClick={() => setOpen(false)}>
              Shfaq {data?.total ?? ''} produkte
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Chip({ to, active, count, children }: { to: string; active: boolean; count?: number; children: React.ReactNode }) {
  return (
    <Link
      to="/kategoria/$slug"
      params={{ slug: to }}
      className={cn(
        'shrink-0 rounded-full border px-4 py-2 text-[0.82rem] font-medium whitespace-nowrap transition-colors',
        active ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40',
      )}
    >
      {children}
      {count != null && <span className={cn('ml-1.5 text-[0.72rem] tabular-nums', active ? 'text-paper/60' : 'text-ink-mute')}>{count}</span>}
    </Link>
  )
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="eyebrow mb-3">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

function Option({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-3.5 py-2 text-[0.82rem] transition-colors',
        active ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40',
      )}
    >
      {children}
    </button>
  )
}

function ActiveFilters({ search, category, onChange }: { search: ProductFilters; category?: string; onChange: (p: Partial<ProductFilters>) => void }) {
  const tags: { label: string; clear: Partial<ProductFilters> }[] = []
  if (search.q) tags.push({ label: `“${search.q}”`, clear: { q: undefined } })
  if (search.koleksioni) tags.push({ label: COLLECTIONS.find(([v]) => v === search.koleksioni)![1], clear: { koleksioni: undefined } })
  if (search.min != null || search.max != null)
    tags.push({
      label: search.max == null ? `Mbi ${formatLek(search.min!)}` : `${formatLek(search.min ?? 0)} – ${formatLek(search.max)}`,
      clear: { min: undefined, max: undefined },
    })
  if (search.lekura) tags.push({ label: search.lekura, clear: { lekura: undefined } })
  if (search.stok) tags.push({ label: 'Në stok', clear: { stok: undefined } })
  if (!category && search.kategoria) tags.push({ label: 'Kategoria', clear: { kategoria: undefined } })
  if (!tags.length) return null
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {tags.map((t) => (
        <button
          key={t.label}
          type="button"
          onClick={() => onChange(t.clear)}
          className="flex items-center gap-1.5 rounded-full bg-blush-soft px-3 py-1.5 text-xs font-medium transition-colors hover:bg-blush/40"
        >
          {t.label} <X className="size-3" aria-label="Hiq filtrin" />
        </button>
      ))}
    </div>
  )
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i}>
          <div className="aspect-[4/5] animate-pulse rounded-2xl bg-paper-2" />
          <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-paper-2" />
          <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-paper-2" />
        </div>
      ))}
    </div>
  )
}
