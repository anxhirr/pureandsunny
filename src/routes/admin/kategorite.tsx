import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { EditDialog } from '#/components/admin/edit-dialog'
import { ImageField } from '#/components/admin/images'
import { AdminPage, Pill, Thumb } from '#/components/admin/ui'
import { Field } from '#/components/shop/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Switch } from '#/components/ui/switch'
import { Textarea } from '#/components/ui/textarea'
import { admin, adminCategoriesQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { slugify } from '#/lib/slug'

export const Route = createFileRoute('/admin/kategorite')({ component: Categories })

type Form = { id?: number; name: string; slug: string; parentId: number | null; description: string; image: string | null; isActive: boolean; sort: number }

function Categories() {
  const qc = useQueryClient()
  const { data } = useQuery(adminCategoriesQuery())
  const [edit, setEdit] = useState<Form | null>(null)
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['admin', 'categories'] })
    void qc.invalidateQueries({ queryKey: ['site'] })
  }
  const save = useMutation({
    mutationFn: (f: Form) => {
      const json = { name: f.name, slug: f.slug || undefined, parentId: f.parentId, description: f.description || null, image: f.image, isActive: f.isActive, sort: f.sort }
      return f.id ? unwrap(admin.categories[':id'].$put({ param: { id: String(f.id) }, json })) : unwrap(admin.categories.$post({ json }))
    },
    onSuccess: () => {
      toast.success('Kategoria u ruajt')
      setEdit(null)
      refresh()
    },
  })
  const del = useMutation({
    mutationFn: (id: number) => unwrap(admin.categories[':id'].$delete({ param: { id: String(id) } })),
    onSuccess: () => {
      setEdit(null)
      refresh()
    },
  })
  const reorder = useMutation({
    mutationFn: (ids: number[]) => unwrap(admin.categories.reorder.$post({ json: { ids } })),
    onSuccess: refresh,
  })
  const roots = (data ?? []).filter((c) => c.parentId == null)
  const kids = (pid: number) => (data ?? []).filter((c) => c.parentId === pid)
  const move = (list: { id: number }[], i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const ids = list.map((c) => c.id)
    ;[ids[i], ids[j]] = [ids[j]!, ids[i]!]
    reorder.mutate(ids)
  }
  const blank = (parentId: number | null): Form => ({ name: '', slug: '', parentId, description: '', image: null, isActive: true, sort: 99 })
  type Cat = NonNullable<typeof data>[number]
  const open = (c: Cat) =>
    setEdit({ id: c.id, name: c.name, slug: c.slug, parentId: c.parentId, description: c.description ?? '', image: c.image, isActive: c.isActive, sort: c.sort })

  const row = (c: Cat, list: Cat[], i: number, child = false) => (
    <div key={c.id} className={child ? 'flex items-center gap-3 py-2 pl-14' : 'flex items-center gap-3 py-3'}>
      {!child && <Thumb id={c.image} />}
      <button type="button" onClick={() => open(c)} className="min-w-0 flex-1 text-left">
        <span className={child ? 'text-sm' : 'font-semibold'}>{c.name}</span>
        <span className="ml-2 text-xs text-ink-mute">{c.count} produkte</span>
      </button>
      {!c.isActive && <Pill>Fshehur</Pill>}
      <div className="flex">
        <button type="button" onClick={() => move(list, i, -1)} disabled={i === 0} className="grid size-8 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-25" aria-label="Lart">
          <ArrowUp className="size-3.5" />
        </button>
        <button type="button" onClick={() => move(list, i, 1)} disabled={i === list.length - 1} className="grid size-8 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-25" aria-label="Poshtë">
          <ArrowDown className="size-3.5" />
        </button>
      </div>
    </div>
  )

  return (
    <AdminPage
      title="Kategoritë"
      description="Klikoni një kategori për ta ndryshuar. Shigjetat ndryshojnë renditjen në menu."
      actions={
        <Button size="sm" onClick={() => setEdit(blank(null))}>
          <Plus className="size-4" /> Kategori kryesore
        </Button>
      }
    >
      <div className="space-y-3">
        {roots.map((r, i) => {
          const children = kids(r.id)
          return (
            <div key={r.id} className="rounded-2xl border border-line bg-white/55 px-4">
              {row(r, roots, i)}
              <div className="divide-y divide-line border-t border-line">
                {children.map((c, j) => row(c, children, j, true))}
                <button type="button" onClick={() => setEdit(blank(r.id))} className="flex items-center gap-1.5 py-2.5 pl-14 text-xs font-semibold text-blush-deep hover:underline">
                  <Plus className="size-3.5" /> Nënkategori
                </button>
              </div>
            </div>
          )
        })}
      </div>
      {edit && (
        <EditDialog
          open
          onOpenChange={(o) => !o && setEdit(null)}
          title={edit.id ? 'Ndrysho kategorinë' : 'Kategori e re'}
          onSubmit={() => save.mutate(edit)}
          busy={save.isPending}
          error={save.error?.message}
          onDelete={edit.id ? () => del.mutate(edit.id!) : undefined}
        >
          <Field label="Emri">
            <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required className="h-11 rounded-xl" />
          </Field>
          <Field label="URL" hint={`/kategoria/${edit.slug || slugify(edit.name)}`}>
            <Input value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: slugify(e.target.value) })} className="h-11 rounded-xl" />
          </Field>
          <Field label="Kategoria prind">
            <select
              value={edit.parentId ?? ''}
              onChange={(e) => setEdit({ ...edit, parentId: e.target.value ? Number(e.target.value) : null })}
              className="h-11 w-full rounded-xl border border-line bg-transparent px-3 text-sm"
            >
              <option value="">— Asnjë (kryesore)</option>
              {roots
                .filter((r) => r.id !== edit.id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Përshkrimi" hint="shfaqet në krye të faqes së kategorisë">
            <Textarea value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} rows={3} className="rounded-xl" />
          </Field>
          <div>
            <p className="mb-2 text-sm font-semibold">Foto</p>
            <ImageField value={edit.image} onChange={(image) => setEdit({ ...edit, image })} aspect="aspect-[3/4]" />
          </div>
          <label className="flex items-center justify-between text-sm">
            E dukshme në dyqan
            <Switch checked={edit.isActive} onCheckedChange={(v) => setEdit({ ...edit, isActive: v })} />
          </label>
        </EditDialog>
      )}
    </AdminPage>
  )
}
