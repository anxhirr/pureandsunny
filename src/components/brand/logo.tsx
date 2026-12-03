import { cn } from '#/lib/utils'

export function Logo({ className }: { className?: string }) {
  return (
    <img
      src="/brand/logo.svg"
      alt="Pure & Sunny — handmade with love"
      width={212}
      height={93}
      className={cn('h-auto select-none', className)}
      draggable={false}
    />
  )
}
