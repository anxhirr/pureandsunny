import { Link, createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { EditDialog } from '#/components/admin/edit-dialog'
import { AdminPage, Empty, Pill, toInt } from '#/components/admin/ui'
import { Field } from '#/components/shop/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { admin, giftCardQuery, giftCardsQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { formatDateTime, formatLek } from '#/lib/format'

export const Route = createFileRoute('/admin/gift-cards')({ component: GiftCards })

const STATUS = { pending: ['Në pritje të pagesës', 'warn'], active: ['Aktive', 'good'], depleted: ['Përdorur', 'neutral'], void: ['Anuluar', 'bad'] } as const

function GiftCards() {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const { data } = useQuery(giftCardsQuery(q || undefined))
  const [creating, setCreating] = useState<{ amount: number; recipientName: string } | null>(null)
  const [openId, setOpenId] = useState<number | null>(null)
  const refresh = () => void qc.invalidateQueries({ queryKey: ['admin'] })
  const create = useMutation({
    mutationFn: (v: { amount: number; recipientName: string }) => unwrap(admin['gift-cards'].$post({ json: { amount: v.amount, recipientName: v.recipientName || undefined } })),
    onSuccess: (g) => {
      toast.success(`U krijua ${g.code}`)
      setCreating(null)
      refresh()
    },
  })
  const act = useMutation({
    mutationFn: async (v: { id: number; op: 'activate' | 'void' }) => {
      const param = { id: String(v.id) }
      if (v.op === 'activate') await unwrap(admin['gift-cards'][':id'].activate.$post({ param }))
      else await unwrap(admin['gift-cards'][':id'].void.$post({ param }))
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  })
  return (
    <AdminPage
      title="Gift Cards"
      description="Kartat e blera online aktivizohen kur porosia dorëzohet (ose manualisht këtu)."
      actions={
        <Button size="sm" onClick={() => setCreating({ amount: 5000, recipientName: '' })}>
          <Plus className="size-4" /> Krijo manualisht
        </Button>
      }
    >
      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-mute" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kodi, marrësi ose nr. porosie" className="h-10 rounded-xl pl-10" />
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white/55">
        {data && !data.length ? (
          <Empty>Asnjë Gift Card.</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-mute">
                <th className="px-4 py-3 font-medium">Kodi</th>
                <th className="px-4 py-3 font-medium">Vlera / bilanci</th>
                <th className="px-4 py-3 font-medium">Marrësi</th>
                <th className="px-4 py-3 font-medium">Porosia</th>
                <th className="px-4 py-3 font-medium">Statusi</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data?.map((g) => {
                const [l, t] = STATUS[g.status]
                return (
                  <tr key={g.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setOpenId(g.id)} className="font-mono font-semibold hover:underline">
                        {g.code}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(g.code)
                          toast.success('U kopjua')
                        }}
                        className="ml-2 align-middle text-ink-mute hover:text-ink"
                        aria-label="Kopjo kodin"
                      >
                        <Copy className="inline size-3.5" />
                      </button>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatLek(g.amount)} <span className="text-ink-mute">/ {formatLek(g.balance)}</span>
                    </td>
                    <td className="px-4 py-3">{g.recipientName ?? '—'}</td>
                    <td className="px-4 py-3">
                      {g.orderId ? (
                        <Link to="/admin/porosite/$id" params={{ id: String(g.orderId) }} className="hover:underline">
                          {g.orderNumber}
                        </Link>
                      ) : (
                        <span className="text-ink-mute">manuale</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Pill tone={t}>{l}</Pill>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {g.status === 'pending' && (
                        <Button size="sm" variant="blush" onClick={() => act.mutate({ id: g.id, op: 'activate' })}>
                          Aktivizo
                        </Button>
                      )}
                      {(g.status === 'pending' || g.status === 'active') && (
                        <Button size="sm" variant="ghost" onClick={() => window.confirm(`Ta anuloj ${g.code}?`) && act.mutate({ id: g.id, op: 'void' })}>
                          Anulo
                        </Button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
      {creating && (
        <EditDialog open onOpenChange={(o) => !o && setCreating(null)} title="Gift Card manuale" onSubmit={() => create.mutate(creating)} busy={create.isPending} error={create.error?.message}>
          <p className="text-sm text-ink-soft">P.sh. për një dhuratë në dyqan fizik ose kompensim. Krijohet aktive menjëherë.</p>
          <Field label="Vlera (L)">
            <Input value={creating.amount} onChange={(e) => setCreating({ ...creating, amount: toInt(e.target.value) })} inputMode="numeric" className="h-11 rounded-xl" />
          </Field>
          <Field label="Marrësi" hint="opsional">
            <Input value={creating.recipientName} onChange={(e) => setCreating({ ...creating, recipientName: e.target.value })} className="h-11 rounded-xl" />
          </Field>
        </EditDialog>
      )}
      {openId && <CardDetail id={openId} onClose={() => setOpenId(null)} />}
    </AdminPage>
  )
}

function CardDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const qc = useQueryClient()
  const { data } = useQuery(giftCardQuery(id))
  const [delta, setDelta] = useState('')
  const [note, setNote] = useState('')
  const adjust = useMutation({
    mutationFn: () => unwrap(admin['gift-cards'][':id'].adjust.$post({ param: { id: String(id) }, json: { delta: Number(delta), note } })),
    onSuccess: () => {
      setDelta('')
      setNote('')
      toast.success('Bilanci u rregullua')
      void qc.invalidateQueries({ queryKey: ['admin'] })
    },
  })
  return (
    <EditDialog open onOpenChange={(o) => !o && onClose()} title={data?.code ?? '…'} onSubmit={() => adjust.mutate()} busy={adjust.isPending} error={adjust.error?.message}>
      {data && (
        <>
          <p className="text-sm">
            Bilanci: <strong>{formatLek(data.balance)}</strong> nga {formatLek(data.amount)}
          </p>
          <ul className="max-h-48 space-y-1.5 overflow-y-auto text-xs">
            {data.ledger.map((l) => (
              <li key={l.id} className="flex justify-between gap-3 rounded-lg bg-paper-2/70 px-3 py-2">
                <span>
                  {formatDateTime(l.createdAt)} · {l.note ?? (l.orderId ? `porosia #${l.orderId}` : "")}
                </span>
                <span className="font-semibold tabular-nums">
                  {l.delta > 0 ? '+' : ''}
                  {formatLek(l.delta)}
                </span>
              </li>
            ))}
          </ul>
          <p className="pt-2 text-sm font-semibold">Rregullo bilancin</p>
          <div className="grid grid-cols-[110px_1fr] gap-2">
            <Input value={delta} onChange={(e) => setDelta(e.target.value.replace(/[^\d-]/g, ''))} placeholder="+/− L" className="h-10 rounded-xl" />
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Arsyeja" className="h-10 rounded-xl" />
          </div>
        </>
      )}
    </EditDialog>
  )
}
