import { Link, createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { CalendarDays, Clock, MapPin } from 'lucide-react'
import { Seed } from '#/components/brand/seed'
import { PageHeader } from '#/components/shop/page-header'
import { FadeIn } from '#/components/shop/reveal'
import { WorkshopImage } from '#/components/shop/workshop-image'
import { Button } from '#/components/ui/button'
import { formatLek, formatTime, formatWeekday } from '#/lib/format'
import { siteQuery, workshopsQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_shop/workshops/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(workshopsQuery()),
  head: () =>
    seo({ title: 'Workshops', description: 'Mësoni të bëni sapunë dhe qirinj me dorë në workshop-et e Pure & Sunny.', path: '/workshops' }),
  component: Workshops,
})

function Workshops() {
  const { data } = useSuspenseQuery(workshopsQuery())
  const { data: site } = useSuspenseQuery(siteQuery())
  const wa = site.settings.business.whatsapp.replace(/\D/g, '')
  return (
    <div className="pb-10">
      <PageHeader
        eyebrow="Mësoni me ne"
        title={
          <>
            Workshops <em className="text-blush-deep">me duar në brumë</em>
          </>
        }
        crumb="Workshops"
        intro="Kalojmë së bashku disa orë në punishte: përzgjedhim vajrat, aromat dhe ngjyrat, dhe secili largohet me krijimin e vet. Grupe të vogla, të gjitha materialet përfshihen."
      />
      <div className="mx-auto mt-12 max-w-[1400px] px-5 md:px-8">
        {data.length ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {data.map((w, i) => {
              const left = w.capacity - w.taken
              return (
                <FadeIn key={w.id} delay={i * 60}>
                  <Link to="/workshops/$slug" params={{ slug: w.slug }} className="group block overflow-hidden rounded-[1.6rem] border border-line transition-colors hover:border-ink/25">
                    <WorkshopImage id={w.image} className="aspect-[16/10]" />
                    <div className="p-6">
                      <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.1em] text-blush-deep uppercase">
                        <CalendarDays className="size-3.5" /> {formatWeekday(w.startsAt)}
                      </p>
                      <h2 className="mt-2 font-display text-[1.9rem] leading-tight">{w.title}</h2>
                      {w.summary && <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{w.summary}</p>}
                      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                        <span className="flex items-center gap-1.5">
                          <Clock className="size-3.5" /> {formatTime(w.startsAt)} · {Math.round(w.durationMin / 60 * 10) / 10} orë
                        </span>
                        {w.location && (
                          <span className="flex items-center gap-1.5">
                            <MapPin className="size-3.5" /> {w.location}
                          </span>
                        )}
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                        <span className="font-semibold">{formatLek(w.price)}</span>
                        <span className={left > 0 ? 'text-sm text-ink-soft' : 'rounded-full bg-ink px-3 py-1 text-xs font-semibold text-paper'}>
                          {left > 0 ? `${left} nga ${w.capacity} vende të lira` : 'Sold out'}
                        </span>
                      </div>
                    </div>
                  </Link>
                </FadeIn>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-[2rem] bg-paper-2/70 px-6 py-20 text-center">
            <Seed className="w-9 text-blush-deep" />
            <p className="mt-5 font-display text-3xl">Datat e reja po vijnë së shpejti</p>
            <p className="mt-2 max-w-md text-sm text-ink-soft">
              Na shkruani në WhatsApp dhe ju njoftojmë sapo të hapim rezervimet. Organizojmë edhe workshop-e private për grupe e evente.
            </p>
            <Button asChild className="mt-7">
              <a href={`https://wa.me/${wa}?text=${encodeURIComponent('Përshëndetje! Dua të njoftohem për workshop-et e ardhshme.')}`} target="_blank" rel="noreferrer">
                Më njoftoni në WhatsApp
              </a>
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
