import { Star } from 'lucide-react'
import { cn } from '#/lib/utils'

export function Stars({ value, className, size = 14 }: { value: number; className?: string; size?: number }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-blush-deep', className)} aria-label={`${value} nga 5 yje`} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} width={size} height={size} strokeWidth={1.5} className={i <= Math.round(value) ? 'fill-current' : 'fill-transparent opacity-50'} />
      ))}
    </span>
  )
}
