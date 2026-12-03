import { Link } from '@tanstack/react-router'
import type { ProductCard as Card } from '#/server/services/catalog'
import { cn } from '#/lib/utils'
import { Picture } from './picture'
import { Price } from './price'
import { Stars } from './stars'
import { WishButton } from './wish-button'

export function ProductCard({ product: p, priority, className }: { product: Card; priority?: boolean; className?: string }) {
  const [first, second] = p.images
  const badge = !p.inStock ? 'Mbaroi' : p.compareAtPrice ? 'Ofertë' : p.isNew ? 'E re' : p.isBestseller ? 'Më e shitur' : null
  return (
    <article className={cn('group relative', className)}>
      <Link to="/produkt/$slug" params={{ slug: p.slug }} className="block" viewTransition>
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-paper-2">
          {first ? (
            <Picture
              image={first}
              alt={first.alt ?? p.name}
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
              priority={priority}
              className="absolute inset-0"
              imgClassName="transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.035]"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center text-ink-mute">
              <span className="font-display text-2xl italic">Pure &amp; Sunny</span>
            </div>
          )}
          {second && (
            <Picture
              image={second}
              alt=""
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 ease-[var(--ease-out)] group-hover:opacity-100 max-md:hidden"
            />
          )}
          {badge && (
            <span
              className={cn(
                'absolute top-3 left-3 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.12em] uppercase',
                !p.inStock ? 'bg-ink/80 text-paper' : p.compareAtPrice ? 'bg-blush text-ink' : 'bg-paper/90 text-ink',
              )}
            >
              {badge}
            </span>
          )}
        </div>
        <div className="mt-3.5 space-y-1 px-0.5">
          <h3 className="font-display text-[1.35rem] leading-tight text-ink">{p.name}</h3>
          {p.shortDescription && <p className="line-clamp-1 text-[0.82rem] text-ink-soft">{p.shortDescription}</p>}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <Price price={p.price} compareAt={p.compareAtPrice} className="text-[0.95rem] font-semibold text-ink" />
            {p.rating && (
              <span className="flex items-center gap-1 text-xs text-ink-soft">
                <Stars value={p.rating.average} size={11} />({p.rating.count})
              </span>
            )}
          </div>
        </div>
      </Link>
      <WishButton productId={p.id} name={p.name} className="absolute top-3 right-3" />
    </article>
  )
}

export function ProductGrid({ products, className }: { products: Card[]; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4', className)}>
      {products.map((p, i) => (
        <ProductCard
          key={p.id}
          product={p}
          priority={i < 4}
          className="animate-fade-up"
        />
      ))}
    </div>
  )
}
