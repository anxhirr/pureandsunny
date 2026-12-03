import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '#/lib/utils'
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog'
import { Picture, type Img } from './picture'

/**
 * Product gallery: thumbnails + large image on desktop, swipeable carousel on mobile,
 * full-screen zoom viewer on click.
 */
export function Gallery({ images, name }: { images: Img[]; name: string }) {
  const [active, setActive] = useState(0)
  const [zoom, setZoom] = useState<number | null>(null)
  const track = useRef<HTMLDivElement>(null)

  // Keep the mobile carousel's dot indicator in sync with scroll position.
  useEffect(() => {
    const el = track.current
    if (!el) return
    const onScroll = () => setActive(Math.round(el.scrollLeft / el.clientWidth))
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  if (!images.length)
    return (
      <div className="grid aspect-[4/5] place-items-center rounded-[1.6rem] bg-paper-2">
        <span className="font-display text-3xl text-ink-mute italic">Pure &amp; Sunny</span>
      </div>
    )

  const current = images[active] ?? images[0]!

  return (
    <div>
      {/* Desktop */}
      <div className="hidden gap-4 md:grid md:grid-cols-[76px_1fr]">
        <div className="flex flex-col gap-3">
          {images.length > 1 &&
            images.map((im, i) => (
              <button
                key={im.id}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Foto ${i + 1}`}
                aria-current={i === active}
                className={cn(
                  'overflow-hidden rounded-xl ring-offset-2 ring-offset-paper transition-[box-shadow,opacity] duration-200',
                  i === active ? 'ring-1 ring-ink' : 'opacity-70 hover:opacity-100',
                )}
              >
                <Picture image={im} sizes="76px" className="aspect-[4/5]" />
              </button>
            ))}
        </div>
        <button
          type="button"
          onClick={() => setZoom(active)}
          className="group relative cursor-zoom-in overflow-hidden rounded-[1.6rem]"
          aria-label="Zmadho foton"
        >
          <Picture key={current.id} image={current} alt={current.alt ?? name} sizes="(min-width: 1024px) 50vw, 90vw" priority className="aspect-[4/5] animate-fade-in" />
          <span className="absolute right-4 bottom-4 grid size-10 place-items-center rounded-full bg-paper/85 opacity-0 backdrop-blur transition-opacity duration-200 group-hover:opacity-100">
            <ZoomIn className="size-4" />
          </span>
        </button>
      </div>

      {/* Mobile carousel */}
      <div className="relative -mx-5 md:hidden">
        <div ref={track} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
          {images.map((im, i) => (
            <button key={im.id} type="button" onClick={() => setZoom(i)} className="w-full shrink-0 snap-center px-5" aria-label={`Zmadho foton ${i + 1}`}>
              <Picture image={im} alt={im.alt ?? name} sizes="100vw" priority={i === 0} className="aspect-[4/5] rounded-[1.4rem]" />
            </button>
          ))}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
            {images.map((im, i) => (
              <span key={im.id} className={cn('h-1.5 rounded-full transition-[width,background-color] duration-300', i === active ? 'w-5 bg-ink' : 'w-1.5 bg-ink/20')} />
            ))}
          </div>
        )}
      </div>

      <Dialog open={zoom != null} onOpenChange={(o) => !o && setZoom(null)}>
        <DialogContent className="h-[100svh] max-h-none w-screen max-w-none rounded-none border-0 bg-paper p-0 sm:max-w-none [&>button]:hidden">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          {zoom != null && <Zoom images={images} index={zoom} onIndex={setZoom} onClose={() => setZoom(null)} name={name} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Zoom({ images, index, onIndex, onClose, name }: { images: Img[]; index: number; onIndex: (n: number) => void; onClose: () => void; name: string }) {
  const im = images[index]!
  const go = (d: number) => onIndex((index + d + images.length) % images.length)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return (
    <div className="relative flex size-full items-center justify-center">
      <Picture key={im.id} image={im} alt={im.alt ?? name} sizes="100vw" fit="contain" className="size-full animate-fade-in bg-transparent" />
      <button type="button" onClick={onClose} className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-paper/90 backdrop-blur" aria-label="Mbyll">
        <X className="size-5" />
      </button>
      {images.length > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} className="absolute left-4 grid size-11 place-items-center rounded-full bg-paper/90 backdrop-blur" aria-label="Foto e mëparshme">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={() => go(1)} className="absolute right-4 grid size-11 place-items-center rounded-full bg-paper/90 backdrop-blur" aria-label="Foto tjetër">
            <ChevronRight className="size-5" />
          </button>
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-paper/90 px-3 py-1 text-xs tabular-nums">
            {index + 1} / {images.length}
          </p>
        </>
      )}
    </div>
  )
}
