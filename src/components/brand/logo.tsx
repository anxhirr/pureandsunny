import { cn } from '#/lib/utils'

/** The brand logo, from the high-quality master (logo/pure-and-sunny-rigjeneruar.png). */
export function Logo({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <img
      src="/brand/logo-360.webp"
      srcSet="/brand/logo-360.webp 360w, /brand/logo-720.webp 720w"
      sizes="170px"
      alt="Pure & Sunny — handmade with love"
      width={1688}
      height={771}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      className={cn('h-auto select-none', className)}
      draggable={false}
    />
  )
}
