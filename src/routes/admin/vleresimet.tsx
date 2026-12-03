import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { AdminPage, Empty, Pill } from '#/components/admin/ui'
import { Stars } from '#/components/shop/stars'
import { Button } from '#/components/ui/button'
import { admin, reviewsQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { formatDateTime } from '#/lib/format'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/admin/vleresimet')({ component: Reviews })

type Status = 'pending' | 'approved' | 'rejected' | 'all'
const TABS: [Status, string][] = [
  ['pending', 'Në pritje'],
  ['approved', 'Aprovuar'],
  ['rejected', 'Refuzuar'],
  ['all', 'Të gjitha'],
]

function Reviews() {
  const [tab, setTab] = useState<Status>('pending')
  const qc = useQueryClient()
  const { data } = useQuery(reviewsQuery(tab))
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['admin'] })
    void qc.invalidateQueries({ queryKey: ['product'] })
  }
  const set = useMutation({
    mutationFn: (v: { id: number; status: 'approved' | 'rejected' | 'pending' }) => unwrap(admin.reviews[':id'].$patch({ param: { id: String(v.id) }, json: { status: v.status } })),
    onSuccess: refresh,
  })
  const del = useMutation({ mutationFn: (id: number) => unwrap(admin.reviews[':id'].$delete({ param: { id: String(id) } })), onSuccess: refresh })
  return (
    <AdminPage title="Vlerësimet" description="Vlerësimet shfaqen në faqen e produktit vetëm pasi t'i aprovoni.">
      <div className="flex gap-1.5">
        {TABS.map(([s, l]) => (
          <button key={s} type="button" onClick={() => setTab(s)} className={cn('rounded-full px-3.5 py-1.5 text-sm', tab === s ? 'bg-ink text-paper' : 'bg-white/60 hover:bg-ink/5')}>
            {l}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {data && !data.length && <Empty>Asnjë vlerësim këtu.</Empty>}
        {data?.map((r) => (
          <div key={r.id} className="rounded-2xl border border-line bg-white/55 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Stars value={r.rating} />
              <span className="font-semibold">{r.name}</span>
              <span className="text-xs text-ink-mute">
                për{' '}
                <a href={`/produkt/${r.productSlug}`} target="_blank" rel="noreferrer" className="underline">
                  {r.productName}
                </a>{' '}
                · {formatDateTime(r.createdAt)}
              </span>
              {tab === 'all' && <Pill tone={r.status === 'approved' ? 'good' : r.status === 'rejected' ? 'bad' : 'warn'}>{r.status}</Pill>}
            </div>
            <p className="mt-2 text-sm leading-relaxed">{r.body}</p>
            <div className="mt-3 flex gap-2">
              {r.status !== 'approved' && (
                <Button size="sm" onClick={() => set.mutate({ id: r.id, status: 'approved' })}>
                  <Check className="size-4" /> Aprovo
                </Button>
              )}
              {r.status !== 'rejected' && (
                <Button size="sm" variant="outline" onClick={() => set.mutate({ id: r.id, status: 'rejected' })}>
                  <X className="size-4" /> Refuzo
                </Button>
              )}
              <Button size="sm" variant="ghost" className="ml-auto text-red-700" onClick={() => window.confirm('Ta fshij përfundimisht?') && del.mutate(r.id)}>
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </AdminPage>
  )
}
