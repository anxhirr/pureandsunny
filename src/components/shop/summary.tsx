import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { cart, useCart, type Quote } from '#/hooks/use-cart'
import { formatLek } from '#/lib/format'
import { cn } from '#/lib/utils'
import { Input } from '../ui/input'

/** Totals block shared by the cart page, checkout and order pages. */
export function Totals({
  t,
  shippingLabel,
  className,
}: {
  t: { subtotal: number; shipping: number; discount: number; giftWrap?: number; giftWrapPrice?: number; giftCardAmount: number; total: number }
  shippingLabel?: string | null
  className?: string
}) {
  const wrap = t.giftWrap ?? t.giftWrapPrice ?? 0
  return (
    <dl className={cn('space-y-2.5 text-sm', className)}>
      <Row label="Nëntotali" value={formatLek(t.subtotal)} />
      {t.discount > 0 && <Row label="Zbritja" value={`−${formatLek(t.discount)}`} accent />}
      {wrap > 0 && <Row label="Paketim dhuratë" value={formatLek(wrap)} />}
      <Row label="Transporti" value={shippingLabel === null ? 'Zgjidhni adresën' : t.shipping === 0 ? 'Falas' : formatLek(t.shipping)} muted={shippingLabel === null} />
      {t.giftCardAmount > 0 && <Row label="Gift Card" value={`−${formatLek(t.giftCardAmount)}`} accent />}
      <div className="flex items-baseline justify-between border-t border-line pt-4">
        <dt className="font-semibold">Totali</dt>
        <dd className="font-display text-3xl tabular-nums">{formatLek(t.total)}</dd>
      </div>
      <p className="text-right text-xs text-ink-mute">Paguhet në dorëzim · çmimet përfshijnë TVSH-në</p>
    </dl>
  )
}

function Row({ label, value, accent, muted }: { label: string; value: string; accent?: boolean; muted?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-ink-soft">{label}</dt>
      <dd className={cn('tabular-nums', accent && 'font-semibold text-blush-deep', muted && 'text-xs text-ink-mute')}>{value}</dd>
    </div>
  )
}

/** Discount code + gift card code entry, stored on the cart and validated by the quote. */
export function Codes({ quote }: { quote: Quote | undefined }) {
  const { discountCode, giftCardCode } = useCart()
  return (
    <div className="space-y-3">
      <CodeField
        label="Kod zbritjeje"
        applied={discountCode}
        ok={!!quote?.discountCode}
        error={quote?.discountError}
        onApply={(v) => cart.patch({ discountCode: v })}
      />
      <CodeField
        label="Gift Card"
        placeholder="PSGC-XXXX-XXXX"
        applied={giftCardCode}
        ok={!!quote?.giftCard}
        error={quote?.giftCardError}
        detail={quote?.giftCard ? `Bilanci: ${formatLek(quote.giftCard.balance)}` : undefined}
        onApply={(v) => cart.patch({ giftCardCode: v })}
      />
    </div>
  )
}

function CodeField({
  label,
  placeholder,
  applied,
  ok,
  error,
  detail,
  onApply,
}: {
  label: string
  placeholder?: string
  applied: string
  ok: boolean
  error?: string | null
  detail?: string
  onApply: (v: string) => void
}) {
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  if (applied)
    return (
      <div className={cn('flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm', ok ? 'border-blush bg-blush-soft/50' : 'border-destructive/40')}>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-semibold">
            {ok && <Check className="size-3.5 text-blush-deep" />}
            {label}: <span className="truncate font-mono text-xs">{applied}</span>
          </p>
          {error ? <p className="text-xs text-destructive">{error}</p> : detail && <p className="text-xs text-ink-soft">{detail}</p>}
        </div>
        <button type="button" onClick={() => onApply('')} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-ink/5" aria-label={`Hiq ${label}`}>
          <X className="size-4" />
        </button>
      </div>
    )
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="block text-sm text-ink-soft underline underline-offset-4 hover:text-ink">
        Keni {label === 'Gift Card' ? 'një Gift Card' : 'një kod zbritjeje'}?
      </button>
    )
  return (
    <div className="flex gap-2">
      <Input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value.toUpperCase())}
        placeholder={placeholder ?? label}
        aria-label={label}
        className="h-11 rounded-xl font-mono uppercase"
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (value.trim()) onApply(value.trim())
          }
        }}
      />
      <button
        type="button"
        onClick={() => value.trim() && onApply(value.trim())}
        className="h-11 shrink-0 rounded-xl border border-ink px-4 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper"
      >
        Apliko
      </button>
    </div>
  )
}
