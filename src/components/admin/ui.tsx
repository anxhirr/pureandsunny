import { Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '#/lib/utils'
import { ORDER_STATUS_LABEL, type OrderStatus } from '#/shared/schemas'

export function AdminPage({
  title,
  description,
  actions,
  back,
  children,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string }
  children: ReactNode
}) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
      {back && (
        <Link to={back.to} className="mb-3 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
          <ChevronLeft className="size-4" /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[2.3rem] leading-none md:text-[2.8rem]">{title}</h1>
          {description && <p className="mt-2 text-sm text-ink-soft">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className="mt-6">{children}</div>
    </div>
  )
}

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-line bg-white/55 p-5', className)}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  e_re: 'bg-blush text-ink',
  konfirmuar: 'bg-amber-100 text-amber-900',
  ne_pergatitje: 'bg-sky-100 text-sky-900',
  derguar: 'bg-indigo-100 text-indigo-900',
  dorezuar: 'bg-emerald-100 text-emerald-900',
  anulluar: 'bg-ink/10 text-ink-soft line-through',
  kthyer: 'bg-ink/10 text-ink-soft',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', STATUS_STYLE[status])}>{ORDER_STATUS_LABEL[status]}</span>
}

export function Pill({ tone = 'neutral', children }: { tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'accent'; children: ReactNode }) {
  const t = {
    neutral: 'bg-ink/[0.06] text-ink-soft',
    good: 'bg-emerald-100 text-emerald-900',
    warn: 'bg-amber-100 text-amber-900',
    bad: 'bg-red-100 text-red-900',
    accent: 'bg-blush text-ink',
  }[tone]
  return <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', t)}>{children}</span>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center text-sm text-ink-soft">{children}</div>
}

export function Thumb({ id, className }: { id?: string | null; className?: string }) {
  return (
    <div className={cn('size-11 shrink-0 overflow-hidden rounded-lg bg-paper-2', className)}>
      {id && <img src={`/uploads/${id}/320.webp`} alt="" loading="lazy" className="size-full object-cover" />}
    </div>
  )
}

/** Integer Lek input that keeps an empty string while typing. */
export function toInt(v: string) {
  const n = Number(v.replace(/\s/g, ''))
  return Number.isFinite(n) ? Math.round(n) : 0
}

export function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-xl border border-line bg-white/55 px-3 text-sm outline-none focus:border-ink/40">
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  )
}
