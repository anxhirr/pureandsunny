import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { CalendarDays, Check, ChevronRight, Clock, MapPin, Users } from 'lucide-react'
import { useState } from 'react'
import { Field } from '#/components/shop/field'
import { Markdown } from '#/components/shop/markdown'
import { WorkshopImage } from '#/components/shop/workshop-image'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import { ApiError, api, unwrap } from '#/lib/api'
import { formatLek, formatTime, formatWeekday } from '#/lib/format'
import { workshopQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'
import { cn } from '#/lib/utils'
import { bookingInput } from '#/shared/schemas'

export const Route = createFileRoute('/_shop/workshops/$slug')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(workshopQuery(params.slug)).catch((e) => {
      if (e instanceof ApiError && e.status === 404) throw notFound()
      throw e
    }),
  head: ({ loaderData: w, params }) =>
    seo({ title: w?.title, description: w?.summary ?? undefined, image: w?.image, path: `/workshops/${params.slug}` }),
  component: WorkshopPage,
})

function WorkshopPage() {
  const { slug } = Route.useParams()
  const { data: w } = useSuspenseQuery(workshopQuery(slug))
  const left = w.capacity - w.taken
  const past = new Date(w.startsAt) < new Date()
  return (
    <div className="mx-auto max-w-[1400px] px-5 pt-8 pb-10 md:px-8 md:pt-12">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-ink-mute">
        <Link to="/workshops" className="hover:text-ink">
          Workshops
        </Link>
        <ChevronRight className="size-3" />
        <span className="text-ink-soft">{w.title}</span>
      </nav>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <div>
          <WorkshopImage id={w.image} priority className="aspect-[4/3] overflow-hidden rounded-[2rem]" />
          {w.description && <Markdown source={w.description} className="mt-10 max-w-2xl" />}
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow">Workshop</p>
          <h1 className="mt-2 text-[2.6rem] leading-[1.02] md:text-[3.4rem]">{w.title}</h1>
          {w.summary && <p className="mt-4 leading-relaxed text-ink-soft">{w.summary}</p>}
          <ul className="mt-6 space-y-2.5 text-sm">
            <li className="flex items-center gap-3">
              <CalendarDays className="size-4 text-blush-deep" /> <span className="capitalize">{formatWeekday(w.startsAt)}</span>
            </li>
            <li className="flex items-center gap-3">
              <Clock className="size-4 text-blush-deep" /> {formatTime(w.startsAt)} · {Math.round((w.durationMin / 60) * 10) / 10} orë
            </li>
            {w.location && (
              <li className="flex items-center gap-3">
                <MapPin className="size-4 text-blush-deep" /> {w.location}
              </li>
            )}
            <li className="flex items-center gap-3">
              <Users className="size-4 text-blush-deep" />
              {left > 0 ? `${left} nga ${w.capacity} vende të lira` : 'Të gjitha vendet janë zënë'}
            </li>
          </ul>
          <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-paper-2" aria-hidden>
            <div className="h-full rounded-full bg-blush-deep" style={{ width: `${Math.min(100, (w.taken / w.capacity) * 100)}%` }} />
          </div>
          <p className="mt-6 font-display text-4xl">
            {formatLek(w.price)} <span className="font-sans text-sm text-ink-soft">/ person · paguhet në vend</span>
          </p>
          {past ? (
            <p className="mt-6 rounded-2xl bg-paper-2 p-5 text-sm">Ky workshop ka përfunduar.</p>
          ) : left > 0 ? (
            <BookingForm slug={w.slug} maxSeats={Math.min(10, left)} />
          ) : (
            <p className="mt-6 rounded-2xl bg-paper-2 p-5 text-sm">Sold out. Na shkruani në WhatsApp për listën e pritjes ose datën e ardhshme.</p>
          )}
        </aside>
      </div>
    </div>
  )
}

function BookingForm({ slug, maxSeats }: { slug: string; maxSeats: number }) {
  const qc = useQueryClient()
  const [seats, setSeats] = useState(1)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const m = useMutation({
    mutationFn: (json: { name: string; phone: string; seats: number; notes?: string }) =>
      unwrap(api.workshops[':slug'].book.$post({ param: { slug }, json })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['workshop', slug] })
      void qc.invalidateQueries({ queryKey: ['workshops'] })
    },
  })
  if (m.isSuccess)
    return (
      <div className="mt-6 animate-fade-up rounded-2xl bg-blush-soft p-6">
        <span className="grid size-10 place-items-center rounded-full bg-ink text-paper">
          <Check className="size-5" />
        </span>
        <p className="mt-4 font-display text-2xl">Rezervimi u mor!</p>
        <p className="mt-1 text-sm text-ink-soft">Do t'ju telefonojmë për ta konfirmuar. Shihemi në punishte!</p>
      </div>
    )
  return (
    <form
      noValidate
      className="mt-6 space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const input = { name: String(f.get('name') ?? ''), phone: String(f.get('phone') ?? ''), seats, notes: String(f.get('notes') ?? '') || undefined }
        const r = bookingInput.safeParse(input)
        if (!r.success) {
          setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])))
          return
        }
        setErrors({})
        m.mutate(r.data)
      }}
    >
      <Field label="Emri dhe mbiemri" error={errors.name}>
        <Input name="name" autoComplete="name" className="h-12 rounded-xl" aria-invalid={!!errors.name} />
      </Field>
      <Field label="Telefoni" hint="Ju telefonojmë për konfirmim" error={errors.phone}>
        <Input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="06X XXX XXXX" className="h-12 rounded-xl" aria-invalid={!!errors.phone} />
      </Field>
      <Field label="Numri i vendeve">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: maxSeats }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={seats === n}
              onClick={() => setSeats(n)}
              className={cn('size-11 rounded-full border text-sm font-semibold transition-colors', seats === n ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40')}
            >
              {n}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Shënime" hint="opsionale">
        <Textarea name="notes" rows={2} maxLength={500} className="rounded-xl" />
      </Field>
      {m.error && <p className="text-sm font-medium text-destructive">{m.error.message}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={m.isPending}>
        {m.isPending ? 'Po rezervohet…' : `Rezervo ${seats > 1 ? `${seats} vende` : 'vendin'}`}
      </Button>
    </form>
  )
}
