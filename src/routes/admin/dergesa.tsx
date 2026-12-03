import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { EditDialog } from '#/components/admin/edit-dialog'
import { AdminPage, Pill, toInt } from '#/components/admin/ui'
import { Field } from '#/components/shop/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Switch } from '#/components/ui/switch'
import { Textarea } from '#/components/ui/textarea'
import { admin, zonesQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { formatLek } from '#/lib/format'
import { COUNTRIES } from '#/shared/schemas'

export const Route = createFileRoute('/admin/dergesa')({ component: Zones })

type Form = { id?: number; name: string; country: 'AL' | 'XK' | 'MK'; cities: string; rate: number; freeOver: string; etaText: string; sort: number; isActive: boolean }

function Zones() {
  const qc = useQueryClient()
  const { data } = useQuery(zonesQuery())
  const [edit, setEdit] = useState<Form | null>(null)
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['admin', 'zones'] })
    void qc.invalidateQueries({ queryKey: ['shipping-zones'] })
  }
  const save = useMutation({
    mutationFn: (f: Form) => {
      const json = {
        name: f.name,
        country: f.country,
        cities: f.cities.split(/[,\n]/).map((c) => c.trim()).filter(Boolean),
        rate: f.rate,
        freeOver: f.freeOver ? toInt(f.freeOver) : null,
        etaText: f.etaText || null,
        sort: f.sort,
        isActive: f.isActive,
      }
      return f.id ? unwrap(admin['shipping-zones'][':id'].$put({ param: { id: String(f.id) }, json })) : unwrap(admin['shipping-zones'].$post({ json }))
    },
    onSuccess: () => {
      toast.success('Zona u ruajt')
      setEdit(null)
      refresh()
    },
  })
  const del = useMutation({
    mutationFn: (id: number) => unwrap(admin['shipping-zones'][':id'].$delete({ param: { id: String(id) } })),
    onSuccess: () => {
      setEdit(null)
      refresh()
    },
  })
  return (
    <AdminPage
      title="Dërgesa"
      description="Një zonë me qytete ka përparësi mbi zonën e gjithë shtetit (p.sh. Tiranë më lirë se pjesa tjetër e Shqipërisë)."
      actions={
        <Button size="sm" onClick={() => setEdit({ name: '', country: 'AL', cities: '', rate: 300, freeOver: '', etaText: '', sort: 10, isActive: true })}>
          <Plus className="size-4" /> Zonë e re
        </Button>
      }
    >
      <div className="divide-y divide-line rounded-2xl border border-line bg-white/55">
        {data?.map((z) => (
          <button
            key={z.id}
            type="button"
            onClick={() => setEdit({ id: z.id, name: z.name, country: z.country as Form['country'], cities: z.cities.join(', '), rate: z.rate, freeOver: z.freeOver ? String(z.freeOver) : '', etaText: z.etaText ?? '', sort: z.sort, isActive: z.isActive })}
            className="flex w-full flex-wrap items-center gap-4 px-4 py-3 text-left hover:bg-ink/[0.025]"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{z.name}</p>
              <p className="text-xs text-ink-soft">
                {COUNTRIES.find((c) => c.code === z.country)?.name}
                {z.cities.length ? ` · ${z.cities.join(', ')}` : ' · gjithë shteti'}
                {z.etaText && ` · ${z.etaText}`}
              </p>
            </div>
            <span className="text-sm font-semibold tabular-nums">{formatLek(z.rate)}</span>
            <span className="w-36 text-right text-xs text-ink-soft">{z.freeOver ? `falas mbi ${formatLek(z.freeOver)}` : 'pragu i përgjithshëm'}</span>
            <Pill tone={z.isActive ? 'good' : 'neutral'}>{z.isActive ? 'Aktive' : 'Joaktive'}</Pill>
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-ink-mute">Pragu i përgjithshëm i transportit falas ndryshohet te Cilësimet.</p>
      {edit && (
        <EditDialog
          open
          onOpenChange={(o) => !o && setEdit(null)}
          title={edit.id ? 'Ndrysho zonën' : 'Zonë e re'}
          onSubmit={() => save.mutate(edit)}
          busy={save.isPending}
          error={save.error?.message}
          onDelete={edit.id ? () => del.mutate(edit.id!) : undefined}
        >
          <Field label="Emri">
            <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required className="h-11 rounded-xl" />
          </Field>
          <Field label="Shteti">
            <select value={edit.country} onChange={(e) => setEdit({ ...edit, country: e.target.value as Form['country'] })} className="h-11 w-full rounded-xl border border-line bg-transparent px-3 text-sm">
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Qytetet" hint="ndani me presje; bosh = gjithë shteti">
            <Textarea value={edit.cities} onChange={(e) => setEdit({ ...edit, cities: e.target.value })} rows={2} className="rounded-xl" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tarifa (L)">
              <Input value={edit.rate} onChange={(e) => setEdit({ ...edit, rate: toInt(e.target.value) })} inputMode="numeric" className="h-11 rounded-xl" />
            </Field>
            <Field label="Falas mbi (L)" hint="opsionale">
              <Input value={edit.freeOver} onChange={(e) => setEdit({ ...edit, freeOver: e.target.value.replace(/\D/g, '') })} inputMode="numeric" className="h-11 rounded-xl" />
            </Field>
          </div>
          <Field label="Koha e dorëzimit" hint="p.sh. 1–2 ditë pune">
            <Input value={edit.etaText} onChange={(e) => setEdit({ ...edit, etaText: e.target.value })} className="h-11 rounded-xl" />
          </Field>
          <label className="flex items-center justify-between text-sm">
            Aktive
            <Switch checked={edit.isActive} onCheckedChange={(v) => setEdit({ ...edit, isActive: v })} />
          </label>
        </EditDialog>
      )}
    </AdminPage>
  )
}
