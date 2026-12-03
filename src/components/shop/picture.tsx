import { useState } from 'react'
import { pickWidth, srcSet } from '#/lib/image'
import { cn } from '#/lib/utils'

export type Img = { id: string; width: number; height: number; blur?: string | null; alt?: string | null }

/**
 * Responsive AVIF/WebP image with a blurred placeholder that fades out on load.
 * `sizes` must describe the rendered width so the browser picks the right file.
 */
export function Picture({
  image,
  sizes,
  alt,
  className,
  imgClassName,
  priority,
  fit = 'cover',
}: {
  image: Img
  sizes: string
  alt?: string
  className?: string
  imgClassName?: string
  priority?: boolean
  fit?: 'cover' | 'contain'
}) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div
      className={cn('relative overflow-hidden bg-paper-2', className)}
      style={image.blur ? { backgroundImage: `url(${image.blur})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
    >
      <picture>
        <source type="image/avif" srcSet={srcSet(image.id, image.width, 'avif')} sizes={sizes} />
        <img
          src={`/uploads/${image.id}/${pickWidth(image.width, 960)}.webp`}
          srcSet={srcSet(image.id, image.width, 'webp')}
          sizes={sizes}
          width={image.width}
          height={image.height}
          alt={alt ?? image.alt ?? ''}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          ref={(el) => {
            if (el?.complete && el.naturalWidth) setLoaded(true)
          }}
          onLoad={() => setLoaded(true)}
          className={cn(
            'size-full transition-opacity duration-500 ease-[var(--ease-out)]',
            fit === 'cover' ? 'object-cover' : 'object-contain',
            loaded ? 'opacity-100' : 'opacity-0',
            imgClassName,
          )}
        />
      </picture>
    </div>
  )
}
