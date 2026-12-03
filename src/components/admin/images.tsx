import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, ImagePlus, Images, Loader2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '#/components/ui/dialog'
import { mediaLibraryQuery } from '#/lib/admin-api'
import { cn } from '#/lib/utils'

export type ImageItem = { id: string; alt?: string | null }

/** Uploads files to /api/admin/uploads (multipart). Returns the processed image ids. */
export async function uploadFiles(files: FileList | File[]) {
  const fd = new FormData()
  for (const f of Array.from(files)) fd.append('file', f)
  const res = await fetch('/api/admin/uploads', { method: 'POST', body: fd, credentials: 'same-origin' })
  const data = (await res.json()) as { id: string }[] | { error: string }
  if (!res.ok || 'error' in data) throw new Error('error' in data ? data.error : 'Ngarkimi dështoi')
  return data
}

function useUploader(onDone: (ids: string[]) => void) {
  const [busy, setBusy] = useState(false)
  const qc = useQueryClient()
  const run = async (files: FileList | File[]) => {
    if (!files.length) return
    setBusy(true)
    try {
      const out = await uploadFiles(files)
      onDone(out.map((o) => o.id))
      void qc.invalidateQueries({ queryKey: ['admin', 'media'] })
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, run }
}

/** Ordered multi-image field: drag & drop upload, pick from library, reorder, alt text, remove. */
export function ImagesField({ value, onChange, max = 20 }: { value: ImageItem[]; onChange: (v: ImageItem[]) => void; max?: number }) {
  const input = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  const [library, setLibrary] = useState(false)
  const { busy, run } = useUploader((ids) => onChange([...value, ...ids.map((id) => ({ id, alt: '' }))].slice(0, max)))
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= value.length) return
    const next = value.slice()
    ;[next[i], next[j]] = [next[j]!, next[i]!]
    onChange(next)
  }
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {value.map((img, i) => (
          <div key={img.id} className="group relative">
            <div className={cn('aspect-[4/5] overflow-hidden rounded-xl bg-paper-2', i === 0 && 'ring-2 ring-ink ring-offset-2 ring-offset-paper')}>
              <img src={`/uploads/${img.id}/320.webp`} alt="" className="size-full object-cover" />
            </div>
            {i === 0 && <span className="absolute top-2 left-2 rounded-full bg-ink px-2 py-0.5 text-[0.6rem] font-bold text-paper">KRYESORE</span>}
            <div className="absolute top-2 right-2 flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
              <IconBtn label="Majtas" onClick={() => move(i, -1)} disabled={i === 0}>
                <ArrowLeft className="size-3.5" />
              </IconBtn>
              <IconBtn label="Djathtas" onClick={() => move(i, 1)} disabled={i === value.length - 1}>
                <ArrowRight className="size-3.5" />
              </IconBtn>
              <IconBtn label="Hiq" onClick={() => onChange(value.filter((_, k) => k !== i))}>
                <X className="size-3.5" />
              </IconBtn>
            </div>
            <input
              value={img.alt ?? ''}
              onChange={(e) => onChange(value.map((v, k) => (k === i ? { ...v, alt: e.target.value } : v)))}
              placeholder="Përshkrimi (alt)"
              className="mt-1.5 w-full rounded-lg border border-line bg-transparent px-2 py-1 text-xs outline-none focus:border-ink/40"
            />
          </div>
        ))}
        {value.length < max && (
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDrag(true)
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDrag(false)
              void run(e.dataTransfer.files)
            }}
            className={cn(
              'flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-3 text-center text-xs transition-colors',
              drag ? 'border-blush-deep bg-blush-soft/50' : 'border-line',
            )}
          >
            {busy ? (
              <Loader2 className="size-5 animate-spin text-ink-mute" />
            ) : (
              <>
                <button type="button" onClick={() => input.current?.click()} className="flex flex-col items-center gap-1 font-semibold">
                  <ImagePlus className="size-5" /> Ngarko foto
                </button>
                <span className="text-ink-mute">ose tërhiqi këtu</span>
                <button type="button" onClick={() => setLibrary(true)} className="mt-1 flex items-center gap-1 text-blush-deep hover:underline">
                  <Images className="size-3.5" /> Nga galeria
                </button>
              </>
            )}
          </div>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && void run(e.target.files)} />
      <MediaLibrary
        open={library}
        onOpenChange={setLibrary}
        multiple
        exclude={value.map((v) => v.id)}
        onPick={(ids) => onChange([...value, ...ids.map((id) => ({ id, alt: '' }))].slice(0, max))}
      />
    </div>
  )
}

/** Single image field (category, workshop, homepage sections). */
export function ImageField({ value, onChange, aspect = 'aspect-[4/3]' }: { value: string | null | undefined; onChange: (id: string | null) => void; aspect?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [library, setLibrary] = useState(false)
  const { busy, run } = useUploader((ids) => onChange(ids[0] ?? null))
  return (
    <div className="flex items-start gap-3">
      <div className={cn('w-36 shrink-0 overflow-hidden rounded-xl bg-paper-2', aspect)}>
        {value ? <img src={`/uploads/${value}/320.webp`} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-xs text-ink-mute">Pa foto</div>}
      </div>
      <div className="flex flex-col gap-1.5">
        <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} Ngarko
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setLibrary(true)}>
          <Images className="size-4" /> Galeria
        </Button>
        {value && (
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}>
            <X className="size-4" /> Hiq
          </Button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => e.target.files && void run(e.target.files)} />
      <MediaLibrary open={library} onOpenChange={setLibrary} onPick={(ids) => onChange(ids[0] ?? null)} />
    </div>
  )
}

export function MediaLibrary({
  open,
  onOpenChange,
  onPick,
  multiple,
  exclude = [],
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  onPick: (ids: string[]) => void
  multiple?: boolean
  exclude?: string[]
}) {
  const { data } = useQuery({ ...mediaLibraryQuery(), enabled: open })
  const [sel, setSel] = useState<string[]>([])
  const [q, setQ] = useState('')
  const items = (data ?? []).filter((m) => !exclude.includes(m.id) && (!q || (m.originalName ?? '').toLowerCase().includes(q.toLowerCase())))
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) setSel([])
      }}
    >
      <DialogContent className="max-h-[88vh] max-w-4xl gap-0 overflow-hidden rounded-2xl bg-paper p-0 sm:max-w-4xl">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <DialogTitle className="font-display text-2xl font-normal">Galeria</DialogTitle>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kërko sipas emrit të skedarit" className="ml-auto h-9 w-56 rounded-full border border-line bg-transparent px-3 text-sm outline-none" />
        </div>
        <div className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto p-4 sm:grid-cols-5 md:grid-cols-6">
          {items.map((m) => {
            const i = sel.indexOf(m.id)
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSel((s) => (i >= 0 ? s.filter((x) => x !== m.id) : multiple ? [...s, m.id] : [m.id]))}
                className={cn('relative aspect-square overflow-hidden rounded-lg', i >= 0 && 'ring-2 ring-ink ring-offset-2 ring-offset-paper')}
              >
                <img src={`/uploads/${m.id}/320.webp`} alt={m.originalName ?? ''} loading="lazy" className="size-full object-cover" />
                {i >= 0 && multiple && <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-ink text-[0.65rem] font-bold text-paper">{i + 1}</span>}
              </button>
            )
          })}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-line p-4">
          <span className="mr-auto text-xs text-ink-mute">{sel.length ? `${sel.length} të zgjedhura` : `${items.length} foto`}</span>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Anulo
          </Button>
          <Button
            disabled={!sel.length}
            onClick={() => {
              onPick(sel)
              setSel([])
              onOpenChange(false)
            }}
          >
            Zgjidh
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} disabled={disabled} className="grid size-7 place-items-center rounded-full bg-paper/95 shadow-sm disabled:opacity-30">
      {children}
    </button>
  )
}
