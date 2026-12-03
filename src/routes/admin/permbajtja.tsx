import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ImageField, ImagesField } from '#/components/admin/images'
import { useSettingsForm } from '#/components/admin/settings-form'
import { AdminPage, Card } from '#/components/admin/ui'
import { Field } from '#/components/shop/field'
import { Markdown } from '#/components/shop/markdown'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Switch } from '#/components/ui/switch'
import { Textarea } from '#/components/ui/textarea'
import { admin, pagesQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/admin/permbajtja')({ component: Content })

function Content() {
  const [tab, setTab] = useState<'home' | 'pages'>('home')
  return (
    <AdminPage title="Përmbajtja" description="Kryefaqja, shiriti i njoftimeve dhe faqet informuese.">
      <div className="flex gap-1.5">
        {(
          [
            ['home', 'Kryefaqja'],
            ['pages', 'Faqet'],
          ] as const
        ).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cn('rounded-full px-3.5 py-1.5 text-sm', tab === k ? 'bg-ink text-paper' : 'bg-white/60 hover:bg-ink/5')}>
            {l}
          </button>
        ))}
      </div>
      <div className="mt-5">{tab === 'home' ? <HomeEditor /> : <PagesEditor />}</div>
    </AdminPage>
  )
}

function HomeEditor() {
  const { s, patch, save } = useSettingsForm()
  if (!s) return <div className="h-96" />
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate(s)
      }}
    >
      <Card title="Shiriti i njoftimeve (sipër faqes)">
        <div className="space-y-3">
          <label className="flex items-center justify-between text-sm">
            I dukshëm
            <Switch checked={s.announcement.enabled} onCheckedChange={(v) => patch('announcement', { enabled: v })} />
          </label>
          <Field label="Teksti">
            <Input value={s.announcement.text} onChange={(e) => patch('announcement', { text: e.target.value })} maxLength={140} className="h-11 rounded-xl" />
          </Field>
          <Field label="Linku" hint="opsional, p.sh. /dyqani?koleksioni=oferta">
            <Input value={s.announcement.link} onChange={(e) => patch('announcement', { link: e.target.value })} className="h-11 rounded-xl" />
          </Field>
        </div>
      </Card>
      <Card title="Hero">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <Field label="Mbititulli">
              <Input value={s.hero.eyebrow} onChange={(e) => patch('hero', { eyebrow: e.target.value })} className="h-11 rounded-xl" />
            </Field>
            <Field label="Titulli" hint="2 fjalët e fundit dalin me italic rozë">
              <Input value={s.hero.title} onChange={(e) => patch('hero', { title: e.target.value })} className="h-11 rounded-xl" />
            </Field>
            <Field label="Nëntitulli">
              <Textarea value={s.hero.subtitle} onChange={(e) => patch('hero', { subtitle: e.target.value })} rows={3} className="rounded-xl" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Butoni">
                <Input value={s.hero.ctaLabel} onChange={(e) => patch('hero', { ctaLabel: e.target.value })} className="h-11 rounded-xl" />
              </Field>
              <Field label="Linku i butonit">
                <Input value={s.hero.ctaLink} onChange={(e) => patch('hero', { ctaLink: e.target.value })} className="h-11 rounded-xl" />
              </Field>
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold">Foto</p>
            <ImageField value={s.hero.image} onChange={(image) => patch('hero', { image })} aspect="aspect-[4/5]" />
            <Field label="Përshkrimi i fotos (alt)">
              <Input value={s.hero.imageAlt} onChange={(e) => patch('hero', { imageAlt: e.target.value })} className="h-11 rounded-xl" />
            </Field>
          </div>
        </div>
      </Card>
      <Card title="Koleksioni sezonal">
        <div className="space-y-3">
          <label className="flex items-center justify-between text-sm">
            I dukshëm
            <Switch checked={s.seasonal.enabled} onCheckedChange={(v) => patch('seasonal', { enabled: v })} />
          </label>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Mbititulli">
              <Input value={s.seasonal.eyebrow} onChange={(e) => patch('seasonal', { eyebrow: e.target.value })} className="h-11 rounded-xl" />
            </Field>
            <Field label="Titulli">
              <Input value={s.seasonal.title} onChange={(e) => patch('seasonal', { title: e.target.value })} className="h-11 rounded-xl" />
            </Field>
          </div>
          <Field label="Teksti">
            <Textarea value={s.seasonal.text} onChange={(e) => patch('seasonal', { text: e.target.value })} rows={2} className="rounded-xl" />
          </Field>
          <Field label="Linku" hint="p.sh. /kategoria/qirinj-sezonale">
            <Input value={s.seasonal.link} onChange={(e) => patch('seasonal', { link: e.target.value })} className="h-11 rounded-xl" />
          </Field>
          <p className="text-sm font-semibold">Fotot (deri në 4)</p>
          <ImagesField value={s.seasonal.images.map((id) => ({ id }))} onChange={(v) => patch('seasonal', { images: v.map((x) => x.id) })} max={4} />
        </div>
      </Card>
      <Card title="Historia jonë">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <Field label="Titulli">
              <Input value={s.story.title} onChange={(e) => patch('story', { title: e.target.value })} className="h-11 rounded-xl" />
            </Field>
            <Field label="Teksti">
              <Textarea value={s.story.text} onChange={(e) => patch('story', { text: e.target.value })} rows={6} className="rounded-xl" />
            </Field>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Foto</p>
            <ImageField value={s.story.image} onChange={(image) => patch('story', { image })} aspect="aspect-square" />
          </div>
        </div>
      </Card>
      <Card title="Grid-i Instagram (deri në 12 foto)">
        <ImagesField value={s.instagram.map((i) => ({ id: i.image }))} onChange={(v) => patch('instagram', v.map((x) => ({ image: x.id, link: s.social.instagram })) as never)} max={12} />
        <p className="mt-2 text-xs text-ink-mute">Çdo foto hap profilin @pureandsunny në Instagram.</p>
      </Card>
      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" size="lg" disabled={save.isPending} className="shadow-lg">
          {save.isPending ? 'Po ruhet…' : 'Ruaj kryefaqen'}
        </Button>
      </div>
    </form>
  )
}

function PagesEditor() {
  const qc = useQueryClient()
  const { data } = useQuery(pagesQuery())
  const [slug, setSlug] = useState<string | null>(null)
  const page = data?.find((p) => p.slug === (slug ?? data[0]?.slug))
  const [draft, setDraft] = useState<{ slug: string; title: string; body: string; isPublished: boolean } | null>(null)
  const current = draft && draft.slug === page?.slug ? draft : page ? { slug: page.slug, title: page.title, body: page.body, isPublished: page.isPublished } : null
  const save = useMutation({
    mutationFn: (p: NonNullable<typeof current>) => unwrap(admin.pages[':slug'].$put({ param: { slug: p.slug }, json: { title: p.title, body: p.body, isPublished: p.isPublished } })),
    onSuccess: () => {
      toast.success('Faqja u ruajt')
      setDraft(null)
      void qc.invalidateQueries({ queryKey: ['admin', 'pages'] })
      void qc.invalidateQueries({ queryKey: ['page'] })
    },
  })
  const [preview, setPreview] = useState(false)
  if (!data || !current) return <div className="h-96" />
  return (
    <div className="grid gap-5 md:grid-cols-[200px_1fr]">
      <nav className="space-y-1">
        {data.map((p) => (
          <button
            key={p.slug}
            type="button"
            onClick={() => {
              setSlug(p.slug)
              setDraft(null)
            }}
            className={cn('block w-full rounded-xl px-3 py-2 text-left text-sm', p.slug === current.slug ? 'bg-ink text-paper' : 'hover:bg-ink/5')}
          >
            {p.title}
          </button>
        ))}
      </nav>
      <Card
        title={
          <span className="flex items-center gap-2">
            {current.title}
            <a href={current.slug === 'rreth-nesh' ? '/rreth-nesh' : `/info/${current.slug}`} target="_blank" rel="noreferrer" className="text-ink-mute hover:text-ink" aria-label="Shiko faqen">
              <ExternalLink className="size-4" />
            </a>
          </span>
        }
        actions={
          <button type="button" onClick={() => setPreview((p) => !p)} className="text-xs font-semibold text-blush-deep">
            {preview ? 'Redakto' : 'Parapamje'}
          </button>
        }
      >
        <div className="space-y-3">
          <Field label="Titulli">
            <Input value={current.title} onChange={(e) => setDraft({ ...current, title: e.target.value })} className="h-11 rounded-xl" />
          </Field>
          {preview ? (
            <Markdown source={current.body} className="max-h-[60vh] overflow-y-auto rounded-xl border border-line p-4" />
          ) : (
            <Field label="Teksti" hint="Markdown: ## Titull, - listë, **bold**, [link](/dyqani)">
              <Textarea value={current.body} onChange={(e) => setDraft({ ...current, body: e.target.value })} rows={18} className="rounded-xl font-mono text-[0.82rem]" />
            </Field>
          )}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={current.isPublished} onCheckedChange={(v) => setDraft({ ...current, isPublished: v })} /> E publikuar
            </label>
            <Button onClick={() => save.mutate(current)} disabled={save.isPending || !draft}>
              {save.isPending ? 'Po ruhet…' : 'Ruaj faqen'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
