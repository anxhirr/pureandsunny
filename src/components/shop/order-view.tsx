import { Check, Copy, Gift } from 'lucide-react'
import { toast } from 'sonner'
import type { Ok, api } from '#/lib/api'
import { formatDateTime, formatLek } from '#/lib/format'
import { cn } from '#/lib/utils'
import { ORDER_STATUS_LABEL } from '#/shared/schemas'
import { Totals } from './summary'

export type TrackedOrder = Ok<Awaited<ReturnType<typeof api.orders.track.$post>>>

const STEPS = ['e_re', 'konfirmuar', 'ne_pergatitje', 'derguar', 'dorezuar'] as const
const STEP_HINT: Record<(typeof STEPS)[number], string> = {
  e_re: 'E morëm porosinë',
  konfirmuar: 'Ju telefonuam dhe e konfirmuam',
  ne_pergatitje: 'Po e përgatisim me kujdes',
  derguar: 'Është te korrieri',
  dorezuar: 'U dorëzua. Faleminderit!',
}

export function OrderView({ order: o }: { order: TrackedOrder }) {
  const idx = STEPS.indexOf(o.status as (typeof STEPS)[number])
  const cancelled = o.status === 'anulluar' || o.status === 'kthyer'
  const when = (s: string) => o.events.filter((e) => e.status === s).at(-1)?.createdAt
  return (
    <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
      <div className="space-y-10">
        {cancelled ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
            <p className="font-semibold">Porosia u {o.status === 'anulluar' ? 'anulua' : 'kthye'}</p>
            {o.events.at(-1)?.note && <p className="mt-1 text-sm text-ink-soft">{o.events.at(-1)!.note}</p>}
          </div>
        ) : (
          <ol className="relative space-y-6 pl-9" aria-label="Statusi i porosisë">
            <span className="absolute top-2 bottom-2 left-[0.69rem] w-px bg-line" aria-hidden />
            {STEPS.map((s, i) => {
              const done = i <= idx
              const t = when(s) ?? (s === 'e_re' ? o.createdAt : undefined)
              return (
                <li key={s} className="relative" aria-current={i === idx ? 'step' : undefined}>
                  <span
                    className={cn(
                      'absolute top-0.5 -left-9 grid size-[1.4rem] place-items-center rounded-full border transition-colors duration-300',
                      done ? 'border-ink bg-ink text-paper' : 'border-ink/20 bg-paper',
                      i === idx && 'ring-4 ring-blush-soft',
                    )}
                  >
                    {done && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <p className={cn('font-semibold', !done && 'text-ink-mute')}>{ORDER_STATUS_LABEL[s]}</p>
                  <p className="text-sm text-ink-soft">
                    {STEP_HINT[s]}
                    {done && t && <span className="text-ink-mute"> · {formatDateTime(t)}</span>}
                  </p>
                </li>
              )
            })}
          </ol>
        )}

        {o.giftCards.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-2xl">Gift Cards</h2>
            {o.giftCards.map((g, i) => (
              <div key={i} className="flex items-center gap-4 rounded-2xl bg-ink p-5 text-paper">
                <Gift className="size-6 shrink-0 text-blush" strokeWidth={1.5} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-paper/70">
                    {formatLek(g.amount)}
                    {g.recipientName && ` · për ${g.recipientName}`}
                  </p>
                  {g.code ? (
                    <p className="mt-0.5 font-mono text-lg tracking-wider">{g.code}</p>
                  ) : (
                    <p className="mt-0.5 text-sm">Kodi shfaqet këtu sapo pagesa të konfirmohet në dorëzim.</p>
                  )}
                </div>
                {g.code && (
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(g.code!)
                      toast.success('Kodi u kopjua')
                    }}
                    className="grid size-10 place-items-center rounded-full bg-paper/10 hover:bg-paper/20"
                    aria-label="Kopjo kodin"
                  >
                    <Copy className="size-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <div>
          <h2 className="font-display text-2xl">Artikujt</h2>
          <ul className="mt-4 divide-y divide-line">
            {o.items.map((it, i) => (
              <li key={i} className="flex gap-4 py-4">
                <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-paper-2">
                  {it.image ? <img src={`/uploads/${it.image}/320.webp`} alt="" loading="lazy" className="size-full object-cover" /> : <div className="grid size-full place-items-center bg-blush-soft"><Gift className="size-5 text-blush-deep" /></div>}
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium">{it.name}</p>
                  {it.options.map((op) => (
                    <p key={op.group} className="text-xs text-ink-soft">
                      {op.group}: {op.value}
                    </p>
                  ))}
                  <p className="text-xs text-ink-mute">Sasia: {it.quantity}</p>
                </div>
                <span className="text-sm font-semibold tabular-nums">{formatLek(it.unitPrice * it.quantity)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-[1.6rem] bg-paper-2/70 p-6">
          <Totals t={o} />
        </div>
        <div className="rounded-[1.6rem] border border-line p-6 text-sm">
          <p className="eyebrow">Dërgesa</p>
          <p className="mt-3 font-semibold">{o.customerName}</p>
          <p className="text-ink-soft">
            {o.address}, {o.city}
          </p>
        </div>
      </aside>
    </div>
  )
}
