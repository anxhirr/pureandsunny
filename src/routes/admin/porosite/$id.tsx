import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Gift, MessageCircle, Phone, Printer } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { AdminPage, Card, OrderStatusBadge, Pill } from '#/components/admin/ui'
import { Totals } from '#/components/shop/summary'
import { Button } from '#/components/ui/button'
import { Textarea } from '#/components/ui/textarea'
import { admin, orderQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { formatDate, formatDateTime, formatLek } from '#/lib/format'
import { siteQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'
import { COUNTRIES, ORDER_STATUS_LABEL, type OrderStatus } from '#/shared/schemas'

export const Route = createFileRoute('/admin/porosite/$id')({ component: OrderDetail })

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  e_re: { to: 'konfirmuar', label: 'Konfirmo porosinë' },
  konfirmuar: { to: 'ne_pergatitje', label: 'Fillo përgatitjen' },
  ne_pergatitje: { to: 'derguar', label: 'Shëno si dërguar' },
  derguar: { to: 'dorezuar', label: 'Shëno si dorëzuar (paguar)' },
}

function OrderDetail() {
  const id = Number(Route.useParams().id)
  const qc = useQueryClient()
  const { data: o } = useQuery(orderQuery(id))
  const { data: site } = useQuery(siteQuery())
  const [note, setNote] = useState('')
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['admin'] })
  }
  const setStatus = useMutation({
    mutationFn: (v: { status: OrderStatus; note?: string }) => unwrap(admin.orders[':id'].status.$patch({ param: { id: String(id) }, json: v })),
    onSuccess: (_, v) => {
      toast.success(`Statusi: ${ORDER_STATUS_LABEL[v.status]}`)
      refresh()
    },
    onError: (e) => toast.error(e.message),
  })
  const addNote = useMutation({
    mutationFn: (n: string) => unwrap(admin.orders[':id'].notes.$post({ param: { id: String(id) }, json: { note: n } })),
    onSuccess: () => {
      setNote('')
      refresh()
    },
  })
  const setPayment = useMutation({
    mutationFn: (paymentStatus: 'pa_paguar' | 'paguar' | 'rimbursuar') => unwrap(admin.orders[':id'].payment.$patch({ param: { id: String(id) }, json: { paymentStatus } })),
    onSuccess: refresh,
  })
  const activate = useMutation({
    mutationFn: (gid: number) => unwrap(admin['gift-cards'][':id'].activate.$post({ param: { id: String(gid) } })),
    onSuccess: () => {
      toast.success('Gift Card u aktivizua — kodi shfaqet te gjurmimi i porosisë')
      refresh()
    },
    onError: (e) => toast.error(e.message),
  })

  if (!o) return <div className="h-96" />
  const next = NEXT[o.status]
  const phone = o.phone.replace(/\D/g, '')
  const b = site?.settings.business

  return (
    <AdminPage
      back={{ to: '/admin/porosite', label: 'Porositë' }}
      title={
        <span className="flex flex-wrap items-center gap-3">
          {o.number} <OrderStatusBadge status={o.status} />
        </span>
      }
      description={`Krijuar më ${formatDateTime(o.createdAt)}`}
      actions={
        <div className="no-print flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={`tel:${o.phone}`}>
              <Phone className="size-4" /> Telefono
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">
              <MessageCircle className="size-4" /> WhatsApp
            </a>
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="size-4" /> Printo
          </Button>
        </div>
      }
    >
      {/* Printable invoice header (only visible on paper) */}
      <div className="mb-6 hidden print:block">
        <img src="/brand/logo.svg" alt="" className="w-40" />
        <p className="mt-2 text-xs">
          {b?.legalName} {b?.nipt && `· NIPT ${b.nipt}`} {b?.address && `· ${b.address}, ${b.city}`} · {b?.phone}
        </p>
        <p className="mt-4 text-lg font-semibold">Fletë porosie {o.number} · {formatDate(o.createdAt)}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          {o.status !== 'anulluar' && o.status !== 'kthyer' && (
            <div className="no-print flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white/55 p-4">
              {next && (
                <Button onClick={() => setStatus.mutate({ status: next.to })} disabled={setStatus.isPending}>
                  {next.label}
                </Button>
              )}
              {o.status !== 'dorezuar' && (
                <Button
                  variant="outline"
                  onClick={() => {
                    const reason = window.prompt('Arsyeja e anulimit (opsionale). Stoku do të rikthehet.')
                    if (reason !== null) setStatus.mutate({ status: 'anulluar', note: reason || undefined })
                  }}
                >
                  Anulo
                </Button>
              )}
              {o.status === 'dorezuar' && (
                <Button
                  variant="outline"
                  onClick={() => {
                    const reason = window.prompt('Arsyeja e kthimit (opsionale). Stoku do të rikthehet.')
                    if (reason !== null) setStatus.mutate({ status: 'kthyer', note: reason || undefined })
                  }}
                >
                  Shëno si kthyer
                </Button>
              )}
              <p className="ml-auto text-xs text-ink-mute">Ndryshimet e statusit i sheh edhe klienti te “Gjurmo porosinë”.</p>
            </div>
          )}

          <Card title={`Artikujt (${o.items.reduce((s, i) => s + i.quantity, 0)})`}>
            <ul className="divide-y divide-line">
              {o.items.map((it) => (
                <li key={it.id} className="flex gap-3 py-3">
                  <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-paper-2">
                    {it.image ? (
                      <img src={`/uploads/${it.image}/320.webp`} alt="" className="size-full object-cover" />
                    ) : (
                      <div className="grid size-full place-items-center bg-blush-soft">
                        <Gift className="size-5 text-blush-deep" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold">{it.name}</p>
                    {it.options.map((op) => (
                      <p key={op.group} className="text-xs text-ink-soft">
                        {op.group}: <strong className="text-ink">{op.value}</strong>
                      </p>
                    ))}
                    <p className="text-xs text-ink-mute">
                      {it.quantity} × {formatLek(it.unitPrice)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{formatLek(it.unitPrice * it.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 border-t border-line pt-4">
              <Totals t={{ ...o, giftWrap: o.giftWrapPrice }} shippingLabel={o.zone?.name ?? ''} />
              {o.discountCode && <p className="mt-2 text-xs text-ink-soft">Kodi i zbritjes: {o.discountCode}</p>}
              {o.giftCardCode && <p className="text-xs text-ink-soft">Gift Card i përdorur: {o.giftCardCode}</p>}
            </div>
          </Card>

          {o.giftWrap && (
            <Card title="🎁 Paketim dhuratë">
              <p className="text-sm whitespace-pre-line">{o.giftMessage || <span className="text-ink-mute">Pa mesazh</span>}</p>
            </Card>
          )}

          {o.giftCards.length > 0 && (
            <Card title="Gift Cards të blera">
              <ul className="space-y-2">
                {o.giftCards.map((g) => (
                  <li key={g.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-paper-2/70 px-3 py-2.5 text-sm">
                    <span className="font-mono font-semibold">{g.code}</span>
                    <span>{formatLek(g.amount)}</span>
                    {g.recipientName && <span className="text-ink-soft">për {g.recipientName}</span>}
                    <span className="ml-auto">
                      {g.status === 'pending' ? (
                        <Button size="sm" variant="blush" onClick={() => activate.mutate(g.id)} disabled={activate.isPending}>
                          Aktivizo
                        </Button>
                      ) : (
                        <Pill tone={g.status === 'active' ? 'good' : 'neutral'}>{g.status === 'active' ? 'Aktive' : g.status === 'void' ? 'Anuluar' : 'Përdorur'}</Pill>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-ink-mute">Aktivizohen automatikisht kur porosia shënohet si e dorëzuar.</p>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card title="Klienti">
            <div className="space-y-1 text-sm">
              <p className="font-semibold">{o.customerName}</p>
              <p>
                <a href={`tel:${o.phone}`} className="hover:underline">
                  {o.phone}
                </a>
              </p>
              {o.email && <p className="text-ink-soft">{o.email}</p>}
              <p className="pt-2">
                {o.address}
                <br />
                {o.city}, {COUNTRIES.find((c) => c.code === o.country)?.name}
              </p>
              {o.notes && (
                <p className="mt-3 rounded-xl bg-blush-soft/60 p-3 text-sm">
                  <strong>Shënim:</strong> {o.notes}
                </p>
              )}
            </div>
          </Card>
          <Card title="Pagesa">
            <p className="text-sm text-ink-soft">Pagesë në dorëzim</p>
            <div className="no-print mt-3 flex gap-1.5">
              {(['pa_paguar', 'paguar', 'rimbursuar'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPayment.mutate(p)}
                  className={cn('rounded-full px-3 py-1.5 text-xs font-semibold', o.paymentStatus === p ? 'bg-ink text-paper' : 'bg-ink/5 hover:bg-ink/10')}
                >
                  {p === 'pa_paguar' ? 'Pa paguar' : p === 'paguar' ? 'Paguar' : 'Rimbursuar'}
                </button>
              ))}
            </div>
          </Card>
          <Card title="Historiku" className="no-print">
            <ol className="space-y-3 text-sm">
              {o.events.map((e) => (
                <li key={e.id} className={cn('border-l-2 pl-3', e.isInternal ? 'border-amber-300' : 'border-ink/20')}>
                  <p className="text-xs text-ink-mute">
                    {formatDateTime(e.createdAt)} {e.isInternal && '· shënim i brendshëm'}
                  </p>
                  {e.status && <p className="font-semibold">{ORDER_STATUS_LABEL[e.status]}</p>}
                  {e.note && <p className="text-ink-soft">{e.note}</p>}
                </li>
              ))}
            </ol>
            <form
              className="mt-4 space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (note.trim()) addNote.mutate(note.trim())
              }}
            >
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Shënim i brendshëm (klienti nuk e sheh)" className="rounded-xl" />
              <Button type="submit" size="sm" variant="outline" disabled={!note.trim() || addNote.isPending}>
                Shto shënimin
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </AdminPage>
  )
}
