import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { EditDialog } from '#/components/admin/edit-dialog'
import { AdminPage, Empty, Pill, toInt } from '#/components/admin/ui'
import { Field } from '#/components/shop/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Switch } from '#/components/ui/switch'
import { admin, discountsQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { formatDate, formatLek } from '#/lib/format'

export const Route = createFileRoute('/admin/zbritjet')({ component: Discounts })

type Form = { id?: number; code: string; type: 'percent' | 'fixed'; value: number; minSubtotal: number; usageLimit: string; startsAt: string; endsAt: string; isActive: boolean }

function Discounts() {
  const qc = useQueryClient()
  const { data } = useQuery(discountsQuery())
  const [edit, setEdit] = useState<Form | null>(null)
  const refresh = () => void qc.invalidateQueries({ queryKey: ['admin', 'discounts'] })
  const save = useMutation({
    mutationFn: (f: Form) => {
      const json = {
        code: f.code,
        type: f.type,
        value: f.value,
        minSubtotal: f.minSubtotal,
        usageLimit: f.usageLimit ? toInt(f.usageLimit) : null,
        startsAt: f.startsAt || null,
        endsAt: f.endsAt || null,
        isActive: f.isActive,
      }
      return f.id ? unwrap(admin.discounts[':id'].$put({ param: { id: String(f.id) }, json })) : unwrap(admin.discounts.$post({ json }))
    },
    onSuccess: () => {
      toast.success('Kodi u ruajt')
      setEdit(null)
      refresh()
    },
  })
  const del = useMutation({
    mutationFn: (id: number) => unwrap(admin.discounts[':id'].$delete({ param: { id: String(id) } })),
    onSuccess: () => {
      setEdit(null)
      refresh()
    },
  })
  return (
    <AdminPage
      title="Kodet e zbritjes"
      description="Zbritjet aplikohen vetëm mbi produktet (jo mbi transportin dhe Gift Card-et)."
      actions={
        <Button size="sm" onClick={() => setEdit({ code: '', type: 'percent', value: 10, minSubtotal: 0, usageLimit: '', startsAt: '', endsAt: '', isActive: true })}>
          <Plus className="size-4" /> Kod i ri
        </Button>
      }
    >
      {data && !data.length ? (
        <Empty>Ende asnjë kod. P.sh. “MIRESEVINI10” për 10% zbritje.</Empty>
      ) : (
        <div className="divide-y divide-line rounded-2xl border border-line bg-white/55">
          {data?.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() =>
                setEdit({
                  id: d.id,
                  code: d.code,
                  type: d.type,
                  value: d.value,
                  minSubtotal: d.minSubtotal,
                  usageLimit: d.usageLimit ? String(d.usageLimit) : '',
                  startsAt: d.startsAt?.slice(0, 10) ?? '',
                  endsAt: d.endsAt?.slice(0, 10) ?? '',
                  isActive: d.isActive,
                })
              }
              className="flex w-full flex-wrap items-center gap-4 px-4 py-3 text-left hover:bg-ink/[0.025]"
            >
              <span className="font-mono font-semibold">{d.code}</span>
              <span className="text-sm">{d.type === 'percent' ? `${d.value}%` : formatLek(d.value)}</span>
              {d.minSubtotal > 0 && <span className="text-xs text-ink-soft">mbi {formatLek(d.minSubtotal)}</span>}
              <span className="ml-auto text-xs text-ink-soft tabular-nums">
                {d.usedCount}
                {d.usageLimit ? `/${d.usageLimit}` : ''} përdorime
                {d.endsAt && ` · deri ${formatDate(d.endsAt)}`}
              </span>
              <Pill tone={d.isActive ? 'good' : 'neutral'}>{d.isActive ? 'Aktiv' : 'Joaktiv'}</Pill>
            </button>
          ))}
        </div>
      )}
      {edit && (
        <EditDialog
          open
          onOpenChange={(o) => !o && setEdit(null)}
          title={edit.id ? 'Ndrysho kodin' : 'Kod i ri'}
          onSubmit={() => save.mutate(edit)}
          busy={save.isPending}
          error={save.error?.message}
          onDelete={edit.id ? () => del.mutate(edit.id!) : undefined}
        >
          <Field label="Kodi">
            <Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase().replace(/\s/g, '') })} required className="h-11 rounded-xl font-mono" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipi">
              <select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as Form['type'] })} className="h-11 w-full rounded-xl border border-line bg-transparent px-3 text-sm">
                <option value="percent">Përqindje (%)</option>
                <option value="fixed">Shumë fikse (L)</option>
              </select>
            </Field>
            <Field label={edit.type === 'percent' ? 'Vlera (%)' : 'Vlera (L)'}>
              <Input value={edit.value} onChange={(e) => setEdit({ ...edit, value: toInt(e.target.value) })} inputMode="numeric" className="h-11 rounded-xl" />
            </Field>
            <Field label="Minimumi i porosisë (L)">
              <Input value={edit.minSubtotal} onChange={(e) => setEdit({ ...edit, minSubtotal: toInt(e.target.value) })} inputMode="numeric" className="h-11 rounded-xl" />
            </Field>
            <Field label="Limit përdorimesh" hint="bosh = pa limit">
              <Input value={edit.usageLimit} onChange={(e) => setEdit({ ...edit, usageLimit: e.target.value.replace(/\D/g, '') })} inputMode="numeric" className="h-11 rounded-xl" />
            </Field>
            <Field label="Nga data" hint="opsionale">
              <Input type="date" value={edit.startsAt} onChange={(e) => setEdit({ ...edit, startsAt: e.target.value })} className="h-11 rounded-xl" />
            </Field>
            <Field label="Deri më" hint="opsionale">
              <Input type="date" value={edit.endsAt} onChange={(e) => setEdit({ ...edit, endsAt: e.target.value })} className="h-11 rounded-xl" />
            </Field>
          </div>
          <label className="flex items-center justify-between text-sm">
            Aktiv
            <Switch checked={edit.isActive} onCheckedChange={(v) => setEdit({ ...edit, isActive: v })} />
          </label>
        </EditDialog>
      )}
    </AdminPage>
  )
}
