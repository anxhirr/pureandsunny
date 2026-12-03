import type { ReactNode } from 'react'
import { useInViewOnce } from '#/hooks/use-in-view'
import { cn } from '#/lib/utils'

/** Plays a one-time clip-path reveal when scrolled into view. */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const [ref, shown] = useInViewOnce<HTMLDivElement>()
  return (
    <div ref={ref} data-shown={shown} className={cn('reveal', className)}>
      {children}
    </div>
  )
}

/** Fades content up once when it enters the viewport. */
export function FadeIn({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const [ref, shown] = useInViewOnce<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className={cn(
        'transition-[opacity,transform] duration-700 ease-[var(--ease-out)] motion-reduce:transform-none',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        className,
      )}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  )
}
