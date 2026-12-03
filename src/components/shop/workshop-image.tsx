import { useQuery } from '@tanstack/react-query'
import { Seed } from '../brand/seed'
import { cn } from '#/lib/utils'
import { mediaQuery } from '#/lib/queries'
import { Picture } from './picture'

/** Workshop images are stored as bare media ids; dimensions come from the media lookup. */
export function WorkshopImage({ id, className, priority }: { id: string | null; className?: string; priority?: boolean }) {
  const { data } = useQuery({ ...mediaQuery(id ? [id] : []), enabled: !!id })
  const img = id ? data?.[id] : undefined
  if (!img)
    return (
      <div className={cn('grid place-items-center bg-blush-soft', className)}>
        <Seed className="w-10 text-blush-deep/60" />
      </div>
    )
  return <Picture image={img} sizes="(min-width: 1280px) 30vw, (min-width: 768px) 48vw, 100vw" priority={priority} className={className} />
}
