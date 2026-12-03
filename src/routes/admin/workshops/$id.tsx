import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageCircle, Phone } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ImageField } from '#/components/admin/images'
import { AdminPage, Card, Empty, Pill, toInt } from '#/components/admin/ui'
import { Field } from '#/components/shop/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import { admin, adminWorkshopQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { formatDateTime } from '#/lib/format'
import { cn } from '#/lib/utils'
import { workshopInput } from '#/shared/schemas'

export const Route = createFileRoute('/admin/workshops/$id')({ component: WorkshopEditor })

type Form = {
  title: string
  summary: string
  description: string
  image: string | null
  startsAt: string
  durationMin: number
  location: string
  price: number
  capacity: number
  status: 'draft' | 'published' | 'cancelled'
}

/** "2026-12-20T17:00" in Albania's local time ⇄ ISO */
const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Tirane', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  )
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}
const fromLocalInput = (v: string) => {
  // Interpret as Europe/Tirane wall time: find the offset at that moment.
  const guess = new Date(`${v}:00Z`)
  const local = new Date(toLocalInput(guess.toISOString()) + ':00Z')
  return new Date(guess.getTime() - (local.getTime() - guess.getTime())).toISOString()
}

function WorkshopEditor() {
  const { id } = Route.useParams()
  const isNew = id === 'i-ri'
  const { data, isPending } = useQuery({ ...adminWorkshopQuery(Number(id)), enabled: !isNew })
  if (!isNew && isPending) return <div className="h-96" />
  const initial: Form = data
    ? {
        title: data.title,
        summary: data.summary ?? '',
        description: data.description ?? '',
        image: data.image,
        startsAt: toLocalInput(data.startsAt),
        durationMin: data.durationMin,
        location: data.location ?? '',
        price: data.price,
        capacity: data.capacity,
        status: data.status,
      }
    : { title: '', summary: '', description: '', image: null, startsAt: '', durationMin: 120, location: 'Punishtja Pure & Sunny, Tiranë', price: 3000, capacity: 8, status: 'draft' }
  return <Editor key={id} id={isNew ? null : Number(id)} initial={initial} bookings={data?.bookings ?? []} slug={data?.slug} />
}

type Booking = { id: number; name: string; phone: string; seats: number; notes: string | null; status: 'e_re' | 'konfirmuar' | 'anulluar'; createdAt: string }

function Editor({ id, initial, bookings, slug }: { id: number | null; initial: Form; bookings: Booking[]; slug?: string }) {
  const [f, setF] = useState(initial)
  const navigate = useNavigate()
  const qc = useQueryClient()
  const save = useMutation({
    mutationFn: () => {
      const json = workshopInput.parse({ ...f, startsAt: fromLocalInput(f.startsAt), summary: f.summary || null, description: f.description || null, location: f.location || null })
      return id ? unwrap(admin.workshops[':id'].$put({ param: { id: String(id) }, json })) : unwrap(admin.workshops.$post({ json }))
    },
    onSuccess: (w) => {
      toast.success('Workshop-i u ruajt')
      void qc.invalidateQueries({ queryKey: ['admin', 'workshops'] })
      void qc.invalidateQueries({ queryKey: ['workshops'] })
      if (!id) void navigate({ to: '/admin/workshops/$id', params: { id: String(w.id) } })
    },
    onError: (e) => toast.error(e.message),
  })
  const del = useMutation({
    mutationFn: () => unwrap(admin.workshops[':id'].$delete({ param: { id: String(id) } })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'workshops'] })
      void navigate({ to: '/admin/workshops' })
    },
  })
  const booking = useMutation({
    mutationFn: (v: { id: number; status: Booking['status'] }) => unwrap(admin.bookings[':id'].$patch({ param: { id: String(v.id) }, json: { status: v.status } })),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin'] }),
  })
  const taken = bookings.filter((b) => b.status !== 'anulluar').reduce((s, b) => s + b.seats, 0)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate()
      }}
    >
      <AdminPage
        back={{ to: '/admin/workshops', label: 'Workshops' }}
        title={f.title || 'Workshop i ri'}
        actions={
          <>
            {id && slug && f.status === 'published' && (
              <Button type="button" variant="ghost" size="sm" asChild>
                <a href={`/workshops/${slug}`} target="_blank" rel="noreferrer">
                  Shiko
                </a>
              </Button>
            )}
            {id && (
              <Button type="button" variant="ghost" size="sm" className="text-red-700" onClick={() => window.confirm('Ta fshij workshop-in dhe rezervimet e tij?') && del.mutate()}>
                Fshi
              </Button>
            )}
            <Button type="submit" size="sm" disabled={save.isPending}>
              {save.isPending ? 'Po ruhet…' : 'Ruaj'}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5">
            <Card title="Detajet">
              <div className="space-y-4">
                <Field label="Titulli">
                  <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required className="h-11 rounded-xl" />
                </Field>
                <Field label="Përmbledhje" hint="1–2 fjali">
                  <Input value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} className="h-11 rounded-xl" />
                </Field>
                <Field label="Përshkrimi" hint="mbështet Markdown: ## titull, - listë, **bold**">
                  <Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} rows={8} className="rounded-xl" />
                </Field>
                <div>
                  <p className="mb-2 text-sm font-semibold">Foto</p>
                  <ImageField value={f.image} onChange={(image) => setF({ ...f, image })} />
                </div>
              </div>
            </Card>
            {id && (
              <Card title={`Rezervimet · ${taken}/${f.capacity} vende`}>
                {bookings.length ? (
                  <ul className="divide-y divide-line">
                    {bookings.map((b) => (
                      <li key={b.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className={cn('font-semibold', b.status === 'anulluar' && 'line-through opacity-50')}>
                            {b.name} · {b.seats} vend{b.seats > 1 ? 'e' : ''}
                          </p>
                          <p className="text-xs text-ink-soft">
                            {b.phone} · {formatDateTime(b.createdAt)}
                          </p>
                          {b.notes && <p className="mt-1 text-xs text-ink-soft">“{b.notes}”</p>}
                        </div>
                        <a href={`tel:${b.phone}`} className="grid size-8 place-items-center rounded-full hover:bg-ink/5" aria-label="Telefono">
                          <Phone className="size-4" />
                        </a>
                        <a href={`https://wa.me/${b.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="grid size-8 place-items-center rounded-full hover:bg-ink/5" aria-label="WhatsApp">
                          <MessageCircle className="size-4" />
                        </a>
                        <select
                          value={b.status}
                          onChange={(e) => booking.mutate({ id: b.id, status: e.target.value as Booking['status'] })}
                          className="h-8 rounded-lg border border-line bg-transparent px-2 text-xs"
                        >
                          <option value="e_re">E re</option>
                          <option value="konfirmuar">Konfirmuar</option>
                          <option value="anulluar">Anulluar</option>
                        </select>
                        {b.status === 'e_re' && <Pill tone="accent">E re</Pill>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty>Ende pa rezervime.</Empty>
                )}
              </Card>
            )}
          </div>
          <div className="space-y-5">
            <Card title="Publikimi">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['published', 'Publikuar'],
                    ['draft', 'Draft'],
                    ['cancelled', 'Anuluar'],
                  ] as const
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setF({ ...f, status: v })}
                    className={cn('rounded-xl border py-2 text-sm font-medium', f.status === v ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink/40')}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </Card>
            <Card title="Kur & ku">
              <div className="space-y-4">
                <Field label="Data dhe ora">
                  <Input type="datetime-local" value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} required className="h-11 rounded-xl" />
                </Field>
                <Field label="Kohëzgjatja (minuta)">
                  <Input value={f.durationMin} onChange={(e) => setF({ ...f, durationMin: toInt(e.target.value) })} inputMode="numeric" className="h-11 rounded-xl" />
                </Field>
                <Field label="Vendi">
                  <Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} className="h-11 rounded-xl" />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Çmimi / person (L)">
                    <Input value={f.price} onChange={(e) => setF({ ...f, price: toInt(e.target.value) })} inputMode="numeric" className="h-11 rounded-xl" />
                  </Field>
                  <Field label="Kapaciteti">
                    <Input value={f.capacity} onChange={(e) => setF({ ...f, capacity: toInt(e.target.value) })} inputMode="numeric" className="h-11 rounded-xl" />
                  </Field>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </AdminPage>
    </form>
  )
}
