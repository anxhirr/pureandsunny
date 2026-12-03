import { formatLek } from '#/lib/format'
import { Seed } from '../brand/seed'

export function GiftCardVisual({ amount = 5000, name }: { amount?: number; name?: string }) {
  return (
    <div className="mx-auto w-full max-w-sm -rotate-3 transition-transform duration-500 ease-[var(--ease-out)] hover:rotate-0">
      <div className="relative aspect-[1.586] overflow-hidden rounded-[1.25rem] bg-ink p-6 text-paper shadow-[0_30px_60px_-30px_rgba(43,36,36,0.7)]">
        <Seed className="absolute -top-2 right-6 w-16 rotate-12 text-paper/25" />
        <Seed className="absolute top-10 right-24 w-8 -rotate-12 text-paper/15" />
        <p className="font-display text-2xl italic">Pure &amp; Sunny</p>
        <p className="text-[0.65rem] tracking-[0.2em] text-paper/60 uppercase">Gift Card</p>
        <div className="absolute inset-x-6 bottom-6 flex items-end justify-between">
          <div className="text-[0.7rem] text-paper/60">{name ? `Për: ${name}` : 'handmade with ♥'}</div>
          <div className="font-display text-4xl text-blush tabular-nums">{formatLek(amount)}</div>
        </div>
      </div>
    </div>
  )
}
