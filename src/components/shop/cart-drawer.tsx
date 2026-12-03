import { Link } from '@tanstack/react-router'
import { Gift, Minus, Plus, Trash2, X } from 'lucide-react'
import { useEffect } from 'react'
import { Drawer } from 'vaul'
import { cart, onCartAdd, useCart, useQuote, type Quote } from '#/hooks/use-cart'
import { createToggle } from '#/hooks/ui-store'
import { formatLek } from '#/lib/format'
import { cn } from '#/lib/utils'
import { Seed } from '../brand/seed'
import { Button } from '../ui/button'
import { Picture } from './picture'

export const useCartDrawer = createToggle()

export function CartDrawer() {
  const { open, setOpen } = useCartDrawer()
  useEffect(() => onCartAdd(() => useCartDrawer.setOpen(true)), [])
  return (
    <Drawer.Root open={open} onOpenChange={setOpen} direction="right">
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-ink/25 backdrop-blur-[2px]" />
        <Drawer.Content
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col bg-paper shadow-[-20px_0_60px_-30px_rgba(43,36,36,0.35)] outline-none"
          aria-describedby={undefined}
        >
          <div className="flex h-16 items-center justify-between border-b border-line px-6">
            <Drawer.Title className="font-display text-2xl">Shporta</Drawer.Title>
            <button type="button" onClick={() => setOpen(false)} aria-label="Mbyll shportën" className="grid size-10 place-items-center rounded-full hover:bg-ink/5">
              <X className="size-5" strokeWidth={1.6} />
            </button>
          </div>
          <CartBody onNavigate={() => setOpen(false)} />
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

function CartBody({ onNavigate }: { onNavigate: () => void }) {
  const state = useCart()
  const { data: quote, isPending } = useQuote()

  if (!state.lines.length) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <Seed className="w-10 text-ink-mute" />
        <p className="mt-5 font-display text-3xl">Shporta është bosh</p>
        <p className="mt-2 text-sm text-ink-soft">Zbuloni sapunët, qirinjtë dhe dhuratat tona të bëra me dorë.</p>
        <Button asChild className="mt-7">
          <Link to="/dyqani" onClick={onNavigate}>
            Shko te dyqani
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <>
      {quote && <FreeShippingBar quote={quote} />}
      <div className="flex-1 overflow-y-auto px-6">
        <CartLines quote={quote} loading={isPending} onNavigate={onNavigate} compact />
      </div>
      <div className="space-y-4 border-t border-line bg-paper px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <GiftWrapToggle />
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-ink-soft">Nëntotali</span>
          <span className="text-lg font-semibold tabular-nums">{quote ? formatLek(quote.subtotal) : '—'}</span>
        </div>
        <p className="-mt-2 text-xs text-ink-mute">Transporti llogaritet në arkë. Pagesa bëhet në dorëzim.</p>
        <Button asChild size="lg" className="w-full" disabled={quote?.hasErrors}>
          <Link to="/checkout" onClick={onNavigate}>
            Vazhdo te arka
          </Link>
        </Button>
        <Link to="/shporta" onClick={onNavigate} className="block text-center text-sm text-ink-soft underline-offset-4 hover:underline">
          Shiko shportën
        </Link>
      </div>
    </>
  )
}

export function FreeShippingBar({ quote, className }: { quote: Quote; className?: string }) {
  if (quote.merchandise <= 0 || quote.freeShippingOver == null) return null
  const pct = Math.min(100, ((quote.freeShippingOver - quote.remainingForFreeShipping) / quote.freeShippingOver) * 100)
  return (
    <div className={cn('border-b border-line bg-blush-soft/60 px-6 py-3.5', className)}>
      <p className="text-[0.8rem]">
        {quote.remainingForFreeShipping > 0 ? (
          <>
            Edhe <strong className="tabular-nums">{formatLek(quote.remainingForFreeShipping)}</strong> për transport falas
          </>
        ) : (
          <strong>Transporti është falas 🎉</strong>
        )}
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-paper">
        <div className="h-full rounded-full bg-blush-deep transition-[width] duration-500 ease-[var(--ease-out)]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function GiftWrapToggle() {
  const { giftWrap } = useCart()
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5 py-3 text-sm transition-colors has-[:checked]:border-blush has-[:checked]:bg-blush-soft/50">
      <input type="checkbox" className="size-4 accent-[var(--blush-deep)]" checked={giftWrap} onChange={(e) => cart.patch({ giftWrap: e.target.checked })} />
      <Gift className="size-4 text-blush-deep" strokeWidth={1.6} />
      <span className="flex-1">Paketim dhuratë me kartolinë</span>
    </label>
  )
}

export function CartLines({
  quote,
  loading,
  onNavigate,
  compact,
}: {
  quote: Quote | undefined
  loading: boolean
  onNavigate?: () => void
  compact?: boolean
}) {
  const state = useCart()
  return (
    <ul className="divide-y divide-line">
      {state.lines.map((l, i) => {
        const q = quote?.lines[i]
        const name = q?.name ?? (l.kind === 'giftcard' ? `Gift Card ${formatLek(l.amount)}` : '…')
        return (
          <li key={i} className={cn('flex gap-4', compact ? 'py-5' : 'py-6')}>
            <div className={cn('shrink-0 overflow-hidden rounded-xl bg-paper-2', compact ? 'size-20' : 'size-24 md:size-28')}>
              {l.kind === 'giftcard' ? (
                <div className="grid size-full place-items-center bg-blush-soft">
                  <Gift className="size-7 text-blush-deep" strokeWidth={1.4} />
                </div>
              ) : q?.image ? (
                <Picture image={q.image} sizes="112px" className="size-full" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {q?.slug ? (
                    <Link to="/produkt/$slug" params={{ slug: q.slug }} onClick={onNavigate} className="font-display text-xl leading-tight hover:text-blush-deep">
                      {name}
                    </Link>
                  ) : (
                    <p className="font-display text-xl leading-tight">{name}</p>
                  )}
                  {q?.options.map((o) => (
                    <p key={o.group} className="mt-0.5 text-xs text-ink-soft">
                      {o.group}: <span className="text-ink">{o.value}</span>
                    </p>
                  ))}
                  {l.kind === 'giftcard' && l.recipientName && <p className="mt-0.5 text-xs text-ink-soft">Për: {l.recipientName}</p>}
                </div>
                <span className={cn('text-sm font-semibold tabular-nums', loading && 'opacity-50')}>
                  {q ? formatLek(q.unitPrice * q.quantity) : ''}
                </span>
              </div>
              {q?.error && <p className="mt-1.5 text-xs font-medium text-destructive">{q.error}</p>}
              <div className="mt-3 flex items-center justify-between">
                <QuantityStepper
                  value={l.quantity}
                  max={q?.maxQuantity ?? 99}
                  onChange={(n) => cart.setQuantity(i, n)}
                />
                <button type="button" onClick={() => cart.remove(i)} className="flex items-center gap-1 text-xs text-ink-mute hover:text-destructive" aria-label={`Hiq ${name}`}>
                  <Trash2 className="size-3.5" /> Hiq
                </button>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function QuantityStepper({ value, max, onChange, size = 'sm' }: { value: number; max: number; onChange: (n: number) => void; size?: 'sm' | 'lg' }) {
  const h = size === 'lg' ? 'h-12' : 'h-9'
  return (
    <div className={cn('inline-flex items-center rounded-full border border-ink/15', h)}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        className={cn('grid aspect-square h-full place-items-center rounded-full hover:bg-ink/5 disabled:opacity-30')}
        aria-label="Zvogëlo sasinë"
        disabled={size === 'lg' && value <= 1}
      >
        <Minus className="size-3.5" />
      </button>
      <span className="min-w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        className="grid aspect-square h-full place-items-center rounded-full hover:bg-ink/5 disabled:opacity-30"
        aria-label="Rrit sasinë"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}
