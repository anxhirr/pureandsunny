import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable, type RowSelectionState } from '@tanstack/react-table'
import { Download, Plus, Search, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { AdminPage, Empty, Pill, Select, Thumb } from '#/components/admin/ui'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { admin, adminCategoriesQuery, adminProductsQuery } from '#/lib/admin-api'
import { unwrap, type Ok, type api } from '#/lib/api'
import { formatLek } from '#/lib/format'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/admin/produktet/')({
  validateSearch: z.object({
    q: z.string().optional(),
    status: z.enum(['draft', 'active', 'archived', 'all']).optional(),
    kategoria: z.coerce.number().optional(),
    stok: z.enum(['low', 'out']).optional(),
    sort: z.enum(['name', 'price', 'stock', 'updatedAt']).optional(),
    dir: z.enum(['asc', 'desc']).optional(),
    page: z.coerce.number().int().min(1).optional(),
  }),
  component: Products,
})

type Row = Ok<Awaited<ReturnType<typeof api.admin.products.$get>>>['rows'][number]
const STATUS = { active: ['Aktiv', 'good'], draft: ['Draft', 'warn'], archived: ['Arkivuar', 'neutral'] } as const

function StockCell({ row }: { row: Row }) {
  const qc = useQueryClient()
  const [v, setV] = useState(String(row.stock))
  useEffect(() => setV(String(row.stock)), [row.stock])
  const m = useMutation({
    mutationFn: (stock: number) => unwrap(admin.products[':id'].stock.$patch({ param: { id: String(row.id) }, json: { stock } })),
    onSuccess: () => {
      toast.success('Stoku u përditësua')
      void qc.invalidateQueries({ queryKey: ['admin', 'products'] })
    },
  })
  if (!row.trackStock) return <span className="text-xs text-ink-mute">pa limit</span>
  const save = () => {
    const n = Math.max(0, Math.round(Number(v)))
    if (Number.isFinite(n) && n !== row.stock) m.mutate(n)
  }
  return (
    <input
      value={v}
      inputMode="numeric"
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setV(e.target.value.replace(/\D/g, ''))}
      onBlur={save}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      aria-label={`Stoku i ${row.name}`}
      className={cn(
        'h-8 w-16 rounded-lg border border-transparent bg-transparent px-2 text-sm tabular-nums outline-none hover:border-line focus:border-ink/40 focus:bg-paper',
        row.stock <= 0 ? 'font-semibold text-red-700' : row.stock <= 3 && 'font-semibold text-amber-700',
      )}
    />
  )
}

const col = createColumnHelper<Row>()

function Products() {
  const s = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const qc = useQueryClient()
  const [q, setQ] = useState(s.q ?? '')
  const [selection, setSelection] = useState<RowSelectionState>({})
  const importRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const t = setTimeout(() => {
      if ((s.q ?? '') !== q) void navigate({ search: (p) => ({ ...p, q: q || undefined, page: undefined }), replace: true })
    }, 300)
    return () => clearTimeout(t)
  }, [q, s.q, navigate])
  const page = s.page ?? 1
  const { data, isFetching } = useQuery(
    adminProductsQuery({
      q: s.q,
      status: s.status,
      kategoria: s.kategoria ? String(s.kategoria) : undefined,
      stok: s.stok,
      sort: s.sort,
      dir: s.dir,
      page: String(page),
      pageSize: '50',
    }),
  )
  const { data: cats } = useQuery(adminCategoriesQuery())

  const bulk = useMutation({
    mutationFn: (status: 'draft' | 'active' | 'archived') =>
      unwrap(admin.products.bulk.$post({ json: { ids: Object.keys(selection).map(Number), status } })),
    onSuccess: () => {
      setSelection({})
      toast.success('U përditësua')
      void qc.invalidateQueries({ queryKey: ['admin', 'products'] })
    },
  })
  const importCsv = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/admin/products/import', { method: 'POST', body: fd, credentials: 'same-origin' })
      const d = (await res.json()) as { created: number; updated: number; errors: string[] } | { error: string }
      if (!res.ok || 'error' in d) throw new Error('error' in d ? d.error : 'Importi dështoi')
      return d
    },
    onSuccess: (d) => {
      toast.success(`Importi: ${d.created} të reja, ${d.updated} të përditësuara`, { description: d.errors.slice(0, 3).join(' · ') || undefined })
      void qc.invalidateQueries({ queryKey: ['admin', 'products'] })
    },
    onError: (e) => toast.error(e.message),
  })

  const sortBy = (k: 'name' | 'price' | 'stock' | 'updatedAt') =>
    void navigate({ search: (p) => ({ ...p, sort: k, dir: p.sort === k && p.dir === 'asc' ? 'desc' : 'asc' }) })

  const columns = [
    col.display({
      id: 'select',
      header: ({ table }) => (
        <input type="checkbox" aria-label="Zgjidh të gjitha" checked={table.getIsAllRowsSelected()} onChange={table.getToggleAllRowsSelectedHandler()} className="size-4 accent-[var(--ink)]" />
      ),
      cell: ({ row }) => (
        <input type="checkbox" aria-label="Zgjidh" checked={row.getIsSelected()} onClick={(e) => e.stopPropagation()} onChange={row.getToggleSelectedHandler()} className="size-4 accent-[var(--ink)]" />
      ),
    }),
    col.accessor('name', {
      header: () => <SortHead label="Produkti" k="name" s={s} onClick={sortBy} />,
      cell: (c) => (
        <div className="flex items-center gap-3">
          <Thumb id={c.row.original.image} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{c.getValue()}</p>
            <p className="truncate text-xs text-ink-mute">{c.row.original.categories.join(', ') || '—'}</p>
          </div>
        </div>
      ),
    }),
    col.accessor('price', {
      header: () => <SortHead label="Çmimi" k="price" s={s} onClick={sortBy} />,
      cell: (c) => (c.getValue() > 0 ? <span className="tabular-nums">{formatLek(c.getValue())}</span> : <Pill tone="warn">Pa çmim</Pill>),
    }),
    col.accessor('stock', { header: () => <SortHead label="Stoku" k="stock" s={s} onClick={sortBy} />, cell: (c) => <StockCell row={c.row.original} /> }),
    col.accessor('status', {
      header: 'Statusi',
      cell: (c) => {
        const [l, t] = STATUS[c.getValue()]
        return <Pill tone={t}>{l}</Pill>
      },
    }),
  ]
  const table = useReactTable({
    data: data?.rows ?? [],
    columns,
    state: { rowSelection: selection },
    onRowSelectionChange: setSelection,
    getRowId: (r) => String(r.id),
    getCoreRowModel: getCoreRowModel(),
  })
  const selected = Object.keys(selection).length
  const pages = data ? Math.max(1, Math.ceil(data.total / 50)) : 1

  return (
    <AdminPage
      title="Produktet"
      description={data ? `${data.total} produkte` : undefined}
      actions={
        <>
          <Button variant="outline" size="sm" asChild>
            <a href="/api/admin/products/export.csv">
              <Download className="size-4" /> CSV
            </a>
          </Button>
          <Button variant="outline" size="sm" onClick={() => importRef.current?.click()} disabled={importCsv.isPending}>
            <Upload className="size-4" /> Importo
          </Button>
          <input ref={importRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => e.target.files?.[0] && importCsv.mutate(e.target.files[0])} />
          <Button size="sm" asChild>
            <Link to="/admin/produktet/$id" params={{ id: 'i-ri' }}>
              <Plus className="size-4" /> Produkt i ri
            </Link>
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-mute" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kërko emër ose SKU" className="h-10 rounded-xl pl-10" />
        </div>
        <Select
          value={s.status ?? ''}
          onChange={(v) => void navigate({ search: (p) => ({ ...p, status: (v || undefined) as typeof s.status, page: undefined }) })}
          options={[
            ['', 'Aktive + draft'],
            ['active', 'Aktive'],
            ['draft', 'Draft'],
            ['archived', 'Arkivuar'],
            ['all', 'Të gjitha'],
          ]}
        />
        <Select
          value={s.kategoria ? String(s.kategoria) : ''}
          onChange={(v) => void navigate({ search: (p) => ({ ...p, kategoria: v ? Number(v) : undefined, page: undefined }) })}
          options={[['', 'Të gjitha kategoritë'], ...(cats ?? []).map((c) => [String(c.id), `${c.parentId ? '— ' : ''}${c.name}`] as [string, string])]}
        />
        <Select
          value={s.stok ?? ''}
          onChange={(v) => void navigate({ search: (p) => ({ ...p, stok: (v || undefined) as typeof s.stok, page: undefined }) })}
          options={[
            ['', 'Çdo stok'],
            ['low', 'Stok i ulët'],
            ['out', 'Mbaruar'],
          ]}
        />
      </div>

      {selected > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm text-paper">
          <span className="mr-2">{selected} të zgjedhura</span>
          {(['active', 'draft', 'archived'] as const).map((st) => (
            <button key={st} type="button" onClick={() => bulk.mutate(st)} className="rounded-full bg-paper/15 px-3 py-1 text-xs font-semibold hover:bg-paper/25">
              → {STATUS[st][0]}
            </button>
          ))}
          <button type="button" onClick={() => setSelection({})} className="ml-auto text-xs underline">
            Anulo
          </button>
        </div>
      )}

      <div className={cn('mt-4 overflow-hidden rounded-2xl border border-line bg-white/55 transition-opacity', isFetching && 'opacity-70')}>
        {data && !data.rows.length ? (
          <Empty>Asnjë produkt nuk përputhet me filtrat.</Empty>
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
                    onClick={() => void navigate({ to: '/admin/produktet/$id', params: { id: r.id } })}
                    className={cn('cursor-pointer border-b border-line last:border-0 hover:bg-ink/[0.025]', r.getIsSelected() && 'bg-blush-soft/40')}
                  >
                    {r.getVisibleCells().map((c) => (
                      <td key={c.id} className="max-w-[22rem] px-4 py-2.5 align-middle">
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
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => void navigate({ search: (p) => ({ ...p, page: page - 1 }) })}>
            ← Para
          </Button>
          <span className="tabular-nums text-ink-soft">
            {page} / {pages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => void navigate({ search: (p) => ({ ...p, page: page + 1 }) })}>
            Pas →
          </Button>
        </div>
      )}
      <p className="mt-4 text-xs text-ink-mute">Këshillë: stoku ndryshohet direkt në tabelë — klikoni numrin, shkruani dhe shtypni Enter.</p>
    </AdminPage>
  )
}

function SortHead({ label, k, s, onClick }: { label: string; k: 'name' | 'price' | 'stock' | 'updatedAt'; s: { sort?: string; dir?: string }; onClick: (k: 'name' | 'price' | 'stock' | 'updatedAt') => void }) {
  return (
    <button type="button" onClick={() => onClick(k)} className="flex items-center gap-1 hover:text-ink">
      {label} {s.sort === k ? (s.dir === 'asc' ? '↑' : '↓') : ''}
    </button>
  )
}
