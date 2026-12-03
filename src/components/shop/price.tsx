import { formatLek } from '#/lib/format'
import { cn } from '#/lib/utils'

export function Price({ price, compareAt, className }: { price: number; compareAt?: number | null; className?: string }) {
  if (price <= 0) return <span className={cn('text-ink-soft', className)}>Çmimi së shpejti</span>
  return (
    <span className={cn('inline-flex items-baseline gap-2 tabular-nums', className)}>
      <span className={compareAt ? 'text-blush-deep' : undefined}>{formatLek(price)}</span>
      {compareAt ? (
        <span className="text-[0.85em] text-ink-mute line-through">
          <span className="sr-only">Çmimi i mëparshëm: </span>
          {formatLek(compareAt)}
        </span>
      ) : null}
    </span>
  )
}
