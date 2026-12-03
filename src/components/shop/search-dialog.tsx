import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Command as Cmdk } from 'cmdk'
import { ArrowRight, Search } from 'lucide-react'
import { useDeferredValue, useEffect, useState } from 'react'
import { createToggle } from '#/hooks/ui-store'
import { searchQuery } from '#/lib/queries'
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog'
import { Picture } from './picture'
import { Price } from './price'

export const useSearch = createToggle()

const SUGGESTIONS = ['Sapun', 'Qiri', 'Lip balm', 'Tea tree', 'Lavandë', 'Dhuratë']

export function SearchDialog() {
  const { open, setOpen } = useSearch()
  const [q, setQ] = useState('')
  const deferred = useDeferredValue(q)
  const { data = [], isFetching } = useQuery(searchQuery(deferred))
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        useSearch.setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (to: () => void) => {
    setOpen(false)
    to()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (setOpen(o), !o && setQ(''))}>
      <DialogContent className="top-[12vh] max-w-xl translate-y-0 gap-0 overflow-hidden rounded-2xl border-line bg-paper p-0 sm:max-w-xl [&>button]:hidden">
        <DialogTitle className="sr-only">Kërko produkte</DialogTitle>
        <Cmdk shouldFilter={false} loop className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-line px-5">
            <Search className="size-4 text-ink-mute" />
            <Cmdk.Input
              value={q}
              onValueChange={setQ}
              placeholder="Kërko sapunë, qirinj, dhurata…"
              className="h-14 flex-1 bg-transparent text-[0.95rem] outline-none placeholder:text-ink-mute"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && q.trim() && !data.length)
                  go(() => navigate({ to: '/dyqani', search: { q: q.trim() } }))
              }}
            />
            {isFetching && <span className="size-3 animate-spin rounded-full border border-ink-mute border-t-transparent" />}
          </div>
          <Cmdk.List className="max-h-[min(60vh,460px)] overflow-y-auto p-2">
            {q.trim().length < 2 ? (
              <div className="px-3 py-4">
                <p className="eyebrow mb-3">Kërkime të shpeshta</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" onClick={() => setQ(s)} className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <Cmdk.Empty className="px-3 py-8 text-center text-sm text-ink-soft">
                  {isFetching ? 'Duke kërkuar…' : `Asnjë rezultat për “${q}”.`}
                </Cmdk.Empty>
                {data.map((p) => (
                  <Cmdk.Item
                    key={p.id}
                    value={String(p.id)}
                    onSelect={() => go(() => navigate({ to: '/produkt/$slug', params: { slug: p.slug } }))}
                    className="flex cursor-pointer items-center gap-4 rounded-xl px-3 py-2.5 data-[selected=true]:bg-ink/5"
                  >
                    <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-paper-2">
                      {p.images[0] && <Picture image={p.images[0]} sizes="56px" className="size-full" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg leading-tight">{p.name}</p>
                      <Price price={p.price} compareAt={p.compareAtPrice} className="text-sm text-ink-soft" />
                    </div>
                  </Cmdk.Item>
                ))}
                {data.length > 0 && (
                  <Cmdk.Item
                    value="all"
                    onSelect={() => go(() => navigate({ to: '/dyqani', search: { q: q.trim() } }))}
                    className="mt-1 flex cursor-pointer items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold data-[selected=true]:bg-ink/5"
                  >
                    Shiko të gjitha rezultatet <ArrowRight className="size-4" />
                  </Cmdk.Item>
                )}
              </>
            )}
          </Cmdk.List>
          <div className="flex items-center justify-between border-t border-line px-5 py-2.5 text-[0.7rem] text-ink-mute">
            <span>↑↓ për të lëvizur · Enter për të hapur</span>
            <Link to="/dyqani" onClick={() => setOpen(false)} className="hover:text-ink">
              Shfleto dyqanin
            </Link>
          </div>
        </Cmdk>
      </DialogContent>
    </Dialog>
  )
}
