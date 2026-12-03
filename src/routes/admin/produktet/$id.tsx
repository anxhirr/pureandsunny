import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm, useStore } from '@tanstack/react-form'
import { Copy, ExternalLink, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ImagesField, type ImageItem } from '#/components/admin/images'
import { AdminPage, Card, toInt } from '#/components/admin/ui'
import { Field } from '#/components/shop/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Switch } from '#/components/ui/switch'
import { Textarea } from '#/components/ui/textarea'
import { admin, adminCategoriesQuery, adminProductQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { slugify } from '#/lib/slug'
import { cn } from '#/lib/utils'
import { productInput, type ProductInput } from '#/shared/schemas'

export const Route = createFileRoute('/admin/produktet/$id')({ component: ProductEditor })

type Group = ProductInput['optionGroups'][number]
const SKIN = ['Të gjitha tipet', 'Normale', 'E thatë', 'E yndyrshme', 'Mikse', 'E ndjeshme', 'Me prirje akneike', 'E pjekur', 'Me hiperpigmentim']

const EMPTY: ProductInput = {
  name: '',
  slug: '',
  shortDescription: '',
  description: '',
  ingredients: '',
  howToUse: '',
  scentNotes: '',
  skinTypes: [],
  price: 0,
  compareAtPrice: null,
  sku: '',
  stock: 10,
  trackStock: true,
  weightG: null,
  status: 'draft',
  isFeatured: false,
  isBestseller: false,
  newUntil: null,
  seoTitle: '',
  seoDescription: '',
  categoryIds: [],
  images: [],
  optionGroups: [],
}

function ProductEditor() {
  const { id } = Route.useParams()
  const isNew = id === 'i-ri'
  const { data, isPending } = useQuery({ ...adminProductQuery(Number(id)), enabled: !isNew })
  if (!isNew && isPending) return <div className="h-96" />
  if (!isNew && !data) return <AdminPage title="Nuk u gjet">Produkti nuk ekziston.</AdminPage>
  const initial: ProductInput = data
    ? {
        ...EMPTY,
        ...data,
        images: data.images.map((i) => ({ id: i.id, alt: i.alt })),
        optionGroups: data.optionGroups.map((g) => ({
          id: g.id,
          name: g.name,
          type: g.type,
          required: g.required,
          maxLength: g.maxLength,
          priceDelta: g.priceDelta,
          values: g.values.map((v) => ({ id: v.id, label: v.label, priceDelta: v.priceDelta })),
        })),
      }
    : EMPTY
  return <Editor key={id} id={isNew ? null : Number(id)} initial={initial} slug={data?.slug} />
}

function Editor({ id, initial, slug }: { id: number | null; initial: ProductInput; slug?: string }) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data: cats } = useQuery(adminCategoriesQuery())

  const save = useMutation({
    mutationFn: (v: ProductInput) =>
      id ? unwrap(admin.products[':id'].$put({ param: { id: String(id) }, json: v })) : unwrap(admin.products.$post({ json: v })),
    onSuccess: (r) => {
      toast.success('Produkti u ruajt')
      void qc.invalidateQueries({ queryKey: ['admin', 'products'] })
      void qc.invalidateQueries({ queryKey: ['admin', 'product', r.id] })
      void qc.invalidateQueries({ queryKey: ['products'] })
      void qc.invalidateQueries({ queryKey: ['product'] })
      if (!id) void navigate({ to: '/admin/produktet/$id', params: { id: String(r.id) } })
    },
    onError: (e) => toast.error(e.message),
  })
  const duplicate = useMutation({
    mutationFn: () => unwrap(admin.products[':id'].duplicate.$post({ param: { id: String(id) } })),
    onSuccess: (r) => {
      toast.success('U krijua një kopje (draft)')
      void navigate({ to: '/admin/produktet/$id', params: { id: String(r.id) } })
    },
  })

  const form = useForm({
    defaultValues: initial,
    validators: {
      onSubmit: ({ value }) => {
        const r = productInput.safeParse(value)
        if (r.success) return undefined
        const first = r.error.issues[0]
        toast.error(`${first?.path.join(' › ')}: ${first?.message}`)
        return { fields: Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])) }
      },
    },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ ...productInput.parse(value), slug: value.slug || undefined })
    },
  })
  const name = useStore(form.store, (s) => s.values.name)
  const status = useStore(form.store, (s) => s.values.status)

  const text = (k: keyof ProductInput, label: string, opts: { rows?: number; hint?: string; placeholder?: string } = {}) => (
    <form.Field name={k}>
      {(f) => (
        <Field label={label} hint={opts.hint} error={f.state.meta.errors[0] as string | undefined}>
          {opts.rows ? (
            <Textarea value={(f.state.value as string) ?? ''} onChange={(e) => f.handleChange(e.target.value as never)} rows={opts.rows} placeholder={opts.placeholder} className="rounded-xl" />
          ) : (
            <Input value={(f.state.value as string) ?? ''} onChange={(e) => f.handleChange(e.target.value as never)} placeholder={opts.placeholder} className="h-11 rounded-xl" />
          )}
        </Field>
      )}
    </form.Field>
  )
  const money = (k: 'price' | 'compareAtPrice' | 'weightG' | 'stock', label: string, hint?: string, nullable = false) => (
    <form.Field name={k}>
      {(f) => (
        <Field label={label} hint={hint}>
          <Input
            inputMode="numeric"
            value={f.state.value == null ? '' : String(f.state.value)}
            onChange={(e) => {
              const raw = e.target.value.replace(/\D/g, '')
              f.handleChange((raw === '' ? (nullable ? null : 0) : toInt(raw)) as never)
            }}
            className="h-11 rounded-xl tabular-nums"
          />
        </Field>
      )}
    </form.Field>
  )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <AdminPage
        back={{ to: '/admin/produktet', label: 'Produktet' }}
        title={name || 'Produkt i ri'}
        actions={
          <>
            {id && slug && status === 'active' && (
              <Button type="button" variant="ghost" size="sm" asChild>
                <a href={`/produkt/${slug}`} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" /> Shiko
                </a>
              </Button>
            )}
            {id && (
              <Button type="button" variant="outline" size="sm" onClick={() => duplicate.mutate()}>
                <Copy className="size-4" /> Dublikoje
              </Button>
            )}
            <form.Subscribe selector={(s) => s.isSubmitting}>
              {(busy) => (
                <Button type="submit" size="sm" disabled={busy}>
                  {busy ? 'Po ruhet…' : 'Ruaj'}
                </Button>
              )}
            </form.Subscribe>
          </>
        }
      >
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-5">
            <Card title="Bazat">
              <div className="space-y-4">
                {text('name', 'Emri')}
                {text('shortDescription', 'Përshkrim i shkurtër', { hint: 'shfaqet te karta dhe sipër çmimit' })}
                {text('description', 'Përshkrimi', { rows: 5 })}
              </div>
            </Card>
            <Card title="Fotot">
              <form.Field name="images">{(f) => <ImagesField value={f.state.value as ImageItem[]} onChange={(v) => f.handleChange(v as never)} />}</form.Field>
              <p className="mt-3 text-xs text-ink-mute">Foto e parë është kryesorja. Format vertikal 4:5 duket më mirë. Fotot optimizohen automatikisht.</p>
            </Card>
            <Card title="Detaje kozmetike / aroma">
              <div className="space-y-4">
                {text('ingredients', 'Përbërësit', { rows: 3 })}
                {text('howToUse', 'Si përdoret', { rows: 3 })}
                {text('scentNotes', 'Aroma', { placeholder: 'p.sh. Vanilje, amber dhe pak dru sandali' })}
                <form.Field name="skinTypes">
                  {(f) => (
                    <div>
                      <p className="mb-2 text-sm font-semibold">Tipi i lëkurës</p>
                      <div className="flex flex-wrap gap-1.5">
                        {SKIN.map((t) => {
                          const on = f.state.value.includes(t)
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => f.handleChange(on ? f.state.value.filter((x) => x !== t) : [...f.state.value, t])}
                              className={cn('rounded-full border px-3 py-1.5 text-xs', on ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink/40')}
                            >
                              {t}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </form.Field>
              </div>
            </Card>
            <Card title="Opsionet & personalizimi">
              <form.Field name="optionGroups">{(f) => <OptionsEditor value={f.state.value} onChange={(v) => f.handleChange(v)} />}</form.Field>
            </Card>
            <Card title="SEO">
              <div className="space-y-4">
                <form.Field name="slug">
                  {(f) => (
                    <Field label="URL" hint={`/produkt/${f.state.value || slugify(name || 'emri')}`}>
                      <Input value={f.state.value ?? ''} onChange={(e) => f.handleChange(slugify(e.target.value))} placeholder="krijohet nga emri" className="h-11 rounded-xl" />
                    </Field>
                  )}
                </form.Field>
                {text('seoTitle', 'Titulli SEO', { hint: 'opsional' })}
                {text('seoDescription', 'Përshkrimi SEO', { rows: 2, hint: 'opsional, ~155 shkronja' })}
              </div>
            </Card>
          </div>

          <div className="space-y-5">
            <Card title="Statusi">
              <form.Field name="status">
                {(f) => (
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['active', 'Aktiv'],
                        ['draft', 'Draft'],
                        ['archived', 'Arkivuar'],
                      ] as const
                    ).map(([v, l]) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => f.handleChange(v)}
                        className={cn('rounded-xl border py-2 text-sm font-medium', f.state.value === v ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink/40')}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                )}
              </form.Field>
              <p className="mt-2 text-xs text-ink-mute">Vetëm produktet aktive shfaqen në dyqan.</p>
              <div className="mt-4 space-y-3">
                <Toggle form={form} name="isFeatured" label="I spikatur (del i pari)" />
                <Toggle form={form} name="isBestseller" label="Më i shitur" />
                <form.Field name="newUntil">
                  {(f) => (
                    <Field label="“E re” deri më" hint="opsionale">
                      <Input type="date" value={f.state.value ?? ''} onChange={(e) => f.handleChange(e.target.value || null)} className="h-11 rounded-xl" />
                    </Field>
                  )}
                </form.Field>
              </div>
            </Card>
            <Card title="Çmimi & stoku">
              <div className="grid grid-cols-2 gap-3">
                {money('price', 'Çmimi (L)')}
                {money('compareAtPrice', 'Çmimi i vjetër', 'për ofertë', true)}
                {money('stock', 'Stoku')}
                {money('weightG', 'Pesha (g)', 'opsionale', true)}
              </div>
              <div className="mt-3 space-y-3">
                <Toggle form={form} name="trackStock" label="Ndiq stokun" />
                {text('sku', 'SKU', { hint: 'opsional' })}
              </div>
            </Card>
            <Card title="Kategoritë">
              <form.Field name="categoryIds">
                {(f) => (
                  <div className="max-h-80 space-y-0.5 overflow-y-auto">
                    {(cats ?? []).map((c) => {
                      const on = f.state.value.includes(c.id)
                      return (
                        <label key={c.id} className={cn('flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-ink/[0.03]', c.parentId ? 'pl-7' : 'font-semibold')}>
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => f.handleChange(on ? f.state.value.filter((x) => x !== c.id) : [...f.state.value, c.id])}
                            className="size-4 accent-[var(--ink)]"
                          />
                          {c.name}
                        </label>
                      )
                    })}
                  </div>
                )}
              </form.Field>
            </Card>
          </div>
        </div>
      </AdminPage>
    </form>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function Toggle({ form, name, label }: { form: any; name: 'isFeatured' | 'isBestseller' | 'trackStock'; label: string }) {
  return (
    <form.Field name={name}>
      {(f: { state: { value: boolean }; handleChange: (v: boolean) => void }) => (
        <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
          {label}
          <Switch checked={f.state.value} onCheckedChange={(v) => f.handleChange(v)} />
        </label>
      )}
    </form.Field>
  )
}

function OptionsEditor({ value, onChange }: { value: Group[]; onChange: (v: Group[]) => void }) {
  const set = (i: number, patch: Partial<Group>) => onChange(value.map((g, k) => (k === i ? { ...g, ...patch } : g)))
  return (
    <div className="space-y-4">
      {value.length === 0 && <p className="text-sm text-ink-soft">Pa opsione. Shtoni p.sh. “Aroma” (zgjedhje) ose “Etiketë me emër” (tekst i personalizuar).</p>}
      {value.map((g, i) => (
        <div key={i} className="rounded-xl border border-line p-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Emri i opsionit">
              <Input value={g.name} onChange={(e) => set(i, { name: e.target.value })} className="h-10 w-48 rounded-lg" placeholder="Aroma" />
            </Field>
            <Field label="Tipi">
              <select value={g.type} onChange={(e) => set(i, { type: e.target.value as Group['type'] })} className="h-10 rounded-lg border border-line bg-transparent px-2 text-sm">
                <option value="select">Zgjedhje</option>
                <option value="text">Tekst (personalizim)</option>
              </select>
            </Field>
            {g.type === 'text' && (
              <>
                <Field label="Maks. shkronja">
                  <Input value={g.maxLength ?? ''} onChange={(e) => set(i, { maxLength: e.target.value ? toInt(e.target.value) : null })} className="h-10 w-24 rounded-lg" inputMode="numeric" />
                </Field>
                <Field label="+ Çmimi (L)">
                  <Input value={g.priceDelta ?? 0} onChange={(e) => set(i, { priceDelta: toInt(e.target.value) })} className="h-10 w-24 rounded-lg" inputMode="numeric" />
                </Field>
              </>
            )}
            <label className="flex h-10 items-center gap-2 text-sm">
              <input type="checkbox" checked={g.required} onChange={(e) => set(i, { required: e.target.checked })} className="size-4 accent-[var(--ink)]" /> E detyrueshme
            </label>
            <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} className="ml-auto grid size-9 place-items-center rounded-full text-ink-mute hover:bg-red-50 hover:text-red-700" aria-label="Fshi opsionin">
              <Trash2 className="size-4" />
            </button>
          </div>
          {g.type === 'select' && (
            <div className="mt-3 space-y-2">
              {(g.values ?? []).map((v, j) => (
                <div key={j} className="flex items-center gap-2">
                  <Input
                    value={v.label}
                    onChange={(e) => set(i, { values: g.values.map((x, k) => (k === j ? { ...x, label: e.target.value } : x)) })}
                    placeholder="Vlera, p.sh. Lavandë"
                    className="h-9 flex-1 rounded-lg"
                  />
                  <span className="text-xs text-ink-mute">+L</span>
                  <Input
                    value={v.priceDelta ?? 0}
                    onChange={(e) => set(i, { values: g.values.map((x, k) => (k === j ? { ...x, priceDelta: toInt(e.target.value) } : x)) })}
                    inputMode="numeric"
                    className="h-9 w-20 rounded-lg"
                  />
                  <button type="button" onClick={() => set(i, { values: g.values.filter((_, k) => k !== j) })} className="grid size-8 place-items-center rounded-full text-ink-mute hover:text-red-700" aria-label="Fshi vlerën">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={() => set(i, { values: [...(g.values ?? []), { label: '', priceDelta: 0 }] })}>
                <Plus className="size-4" /> Shto vlerë
              </Button>
            </div>
          )}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, { name: '', type: 'select', required: true, priceDelta: 0, values: [{ label: '', priceDelta: 0 }] }])}>
          <Plus className="size-4" /> Opsion zgjedhjeje
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...value, { name: 'Etiketë me emër', type: 'text', required: false, maxLength: 24, priceDelta: 200, values: [] }])}
        >
          <Plus className="size-4" /> Tekst personalizimi
        </Button>
      </div>
    </div>
  )
}
