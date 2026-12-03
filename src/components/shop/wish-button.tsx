import { Heart } from 'lucide-react'
import { toggleWish, useIsWished } from '#/hooks/use-wishlist'
import { cn } from '#/lib/utils'

export function WishButton({ productId, name, className }: { productId: number; name: string; className?: string }) {
  const wished = useIsWished(productId)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggleWish(productId)
      }}
      aria-pressed={wished}
      aria-label={wished ? `Hiqe ${name} nga të preferuarat` : `Shto ${name} te të preferuarat`}
      className={cn(
        'grid size-9 place-items-center rounded-full bg-paper/85 text-ink backdrop-blur transition-[transform,background-color] duration-200 ease-[var(--ease-out)] hover:bg-paper active:scale-90',
        className,
      )}
    >
      <Heart
        className={cn('size-4 transition-[fill,color,transform] duration-200', wished && 'scale-110 fill-blush-deep text-blush-deep')}
        strokeWidth={1.6}
      />
    </button>
  )
}
