import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { AdminPage, Empty, OrderStatusBadge, Pill } from '#/components/admin/ui'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { ordersQuery } from '#/lib/admin-api'
import type { Ok, api } from '#/lib/api'
import { formatDateTime, formatLek } from '#/lib/format'
import { cn } from '#/lib/utils'
import { ORDER_STATUSES, ORDER_STATUS_LABEL } from '#/shared/schemas'

export const Route = createFileRoute('/admin/porosite/')({
  validateSearch: z.object({
    status: z.string().optional(),
    q: z.string().optional(),
    page: z.coerce.number().int().min(1).optional(),
  }),
  component: Orders,
})

type Row = Ok<Awaited<ReturnType<typeof api.admin.orders.$get>>>['rows'][number]
const col = createColumnHelper<Row>()
const columns = [
  col.accessor('number', {
    header: 'Porosia',
    cell: (c) => (
      <div>
        <p className="font-semibold">{c.getValue()}</p>
        <p className="text-xs text-ink-mute">{formatDateTime(c.row.original.createdAt)}</p>
      </div>
    ),
  }),
  col.accessor('customerName', {
    header: 'Klienti',
    cell: (c) => (
      <div>
        <p>{c.getValue()}</p>
        <p className="text-xs text-ink-mute">
          {c.row.original.city} · {c.row.original.phone}
        </p>
      </div>
    ),
  }),
  col.accessor('itemCount', { header: 'Artikuj', cell: (c) => <span className="tabular-nums">{c.getValue()}</span> }),
  col.accessor('total', { header: 'Totali', cell: (c) => <span className="font-semibold tabular-nums">{formatLek(c.getValue())}</span> }),
  col.accessor('status', { header: 'Statusi', cell: (c) => <OrderStatusBadge status={c.getValue()} /> }),
  col.accessor('paymentStatus', {
    header: 'Pagesa',
    cell: (c) => <Pill tone={c.getValue() === 'paguar' ? 'good' : c.getValue() === 'rimbursuar' ? 'neutral' : 'warn'}>{c.getValue() === 'paguar' ? 'Paguar' : c.getValue() === 'rimbursuar' ? 'Rimbursuar' : 'Pa paguar'}</Pill>,
  }),
]

const TABS = [['aktive', 'Aktive'], ...ORDER_STATUSES.map((s) => [s, ORDER_STATUS_LABEL[s]]), ['all', 'Të gjitha']] as const

function Orders() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const status = search.status ?? 'aktive'
  const page = search.page ?? 1
  const [q, setQ] = useState(search.q ?? '')
  useEffect(() => {
    const t = setTimeout(() => {
      if ((search.q ?? '') !== q) void navigate({ search: (s) => ({ ...s, q: q || undefined, page: undefined }), replace: true })
    }, 300)
    return () => clearTimeout(t)
  }, [q, search.q, navigate])
  const { data, isFetching } = useQuery(ordersQuery({ status, q: search.q, page }))
  const table = useReactTable({ data: data?.rows ?? [], columns, getCoreRowModel: getCoreRowModel() })
  const count = (s: string) => {
    if (!data) return null
    if (s === 'all') return data.counts.reduce((a, c) => a + c.n, 0)
    if (s === 'aktive') return data.counts.filter((c) => ['e_re', 'konfirmuar', 'ne_pergatitje', 'derguar'].includes(c.status)).reduce((a, c) => a + c.n, 0)
    return data.counts.find((c) => c.status === s)?.n ?? 0
  }
  const pages = data ? Math.max(1, Math.ceil(data.total / 25)) : 1

  return (
    <AdminPage title="Porositë" description="Porositë e reja shfaqen këtu menjëherë, me njoftim.">
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {TABS.map(([s, l]) => (
          <button
            key={s}
            type="button"
            onClick={() => void navigate({ search: (p) => ({ ...p, status: s === 'aktive' ? undefined : s, page: undefined }) })}
            className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors', status === s ? 'bg-ink text-paper' : 'bg-white/60 hover:bg-ink/5')}
          >
            {l} <span className="ml-1 text-xs opacity-60 tabular-nums">{count(s)}</span>
          </button>
        ))}
      </div>
      <div className="relative mt-4 max-w-sm">
        <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-mute" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kërko nr., emër, telefon, qytet" className="h-11 rounded-xl pl-10" />
      </div>
      <div className={cn('mt-4 overflow-hidden rounded-2xl border border-line bg-white/55 transition-opacity', isFetching && 'opacity-70')}>
        {data && !data.rows.length ? (
          <Empty>Asnjë porosi këtu.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-line text-left text-xs text-ink-mute">
                    {hg.headers.map((h) => (
                      <th key={h.id} className="px-4 py-3 font-medium">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => void navigate({ to: '/admin/porosite/$id', params: { id: String(r.original.id) } })}
                    className={cn('cursor-pointer border-b border-line last:border-0 hover:bg-ink/[0.025]', r.original.status === 'e_re' && 'bg-blush-soft/40')}
                  >
                    {r.getVisibleCells().map((c) => (
                      <td key={c.id} className="px-4 py-3 align-middle">
                        {flexRender(c.column.columnDef.cell, c.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-2 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => void navigate({ search: (s) => ({ ...s, page: page - 1 }) })}>
            ← Para
          </Button>
          <span className="tabular-nums text-ink-soft">
            {page} / {pages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => void navigate({ search: (s) => ({ ...s, page: page + 1 }) })}>
            Pas →
          </Button>
        </div>
      )}
    </AdminPage>
  )
}
