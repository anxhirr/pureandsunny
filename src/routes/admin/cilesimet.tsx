import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useSettingsForm } from '#/components/admin/settings-form'
import { AdminPage, Card, toInt } from '#/components/admin/ui'
import { Field } from '#/components/shop/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { admin, usersQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import type { SiteSettings } from '#/shared/settings'

export const Route = createFileRoute('/admin/cilesimet')({ component: Settings })

function Settings() {
  const { s, patch, save } = useSettingsForm()
  return (
    <AdminPage title="Cilësimet">
      {!s ? (
        <div className="h-96" />
      ) : (
        <div className="space-y-5">
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault()
              save.mutate(s)
            }}
          >
            <Card title="Biznesi" actions={<span className="text-xs text-ink-mute">shfaqen në footer, kontakt dhe faturë</span>}>
              <div className="grid gap-3 md:grid-cols-2">
                {(
                  [
                    ['legalName', 'Emri ligjor'],
                    ['nipt', 'NIPT'],
                    ['address', 'Adresa'],
                    ['city', 'Qyteti'],
                    ['phone', 'Telefoni'],
                    ['whatsapp', 'WhatsApp (me prefiks, p.sh. +3556…)'],
                    ['email', 'Email'],
                    ['hours', 'Orari'],
                    ['mapUrl', 'Link Google Maps'],
                  ] as [keyof SiteSettings['business'], string][]
                ).map(([k, l]) => (
                  <Field key={k} label={l}>
                    <Input value={s.business[k]} onChange={(e) => patch('business', { [k]: e.target.value })} className="h-11 rounded-xl" />
                  </Field>
                ))}
              </div>
            </Card>
            <Card title="Rrjetet sociale">
              <div className="grid gap-3 md:grid-cols-2">
                {(
                  [
                    ['instagram', 'Instagram'],
                    ['instagramAroma', 'Instagram Aromatherapy'],
                    ['facebook', 'Facebook'],
                    ['tiktok', 'TikTok'],
                  ] as [keyof SiteSettings['social'], string][]
                ).map(([k, l]) => (
                  <Field key={k} label={l}>
                    <Input value={s.social[k]} onChange={(e) => patch('social', { [k]: e.target.value })} className="h-11 rounded-xl" />
                  </Field>
                ))}
              </div>
            </Card>
            <Card title="Arka">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Transport falas mbi (L)" hint="0 = asnjëherë">
                  <Input value={s.checkout.freeShippingOver} onChange={(e) => patch('checkout', { freeShippingOver: toInt(e.target.value) })} inputMode="numeric" className="h-11 rounded-xl" />
                </Field>
                <Field label="Çmimi i paketimit dhuratë (L)">
                  <Input value={s.checkout.giftWrapPrice} onChange={(e) => patch('checkout', { giftWrapPrice: toInt(e.target.value) })} inputMode="numeric" className="h-11 rounded-xl" />
                </Field>
                <Field label="Shënimi për pagesën në dorëzim">
                  <Input value={s.checkout.codNote} onChange={(e) => patch('checkout', { codNote: e.target.value })} className="h-11 rounded-xl" />
                </Field>
              </div>
            </Card>
            <div className="flex justify-end">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? 'Po ruhet…' : 'Ruaj cilësimet'}
              </Button>
            </div>
          </form>
          <Users />
          <Password />
        </div>
      )}
    </AdminPage>
  )
}

function Users() {
  const qc = useQueryClient()
  const { me } = Route.useRouteContext()
  const { data } = useQuery(usersQuery())
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const add = useMutation({
    mutationFn: () => unwrap(admin.users.$post({ json: f })),
    onSuccess: () => {
      toast.success('Përdoruesi u shtua')
      setF({ name: '', email: '', password: '' })
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
  })
  const del = useMutation({
    mutationFn: (id: number) => unwrap(admin.users[':id'].$delete({ param: { id: String(id) } })),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
    onError: (e) => toast.error(e.message),
  })
  return (
    <Card title="Përdoruesit e panelit">
      <ul className="divide-y divide-line">
        {data?.map((u) => (
          <li key={u.id} className="flex items-center gap-3 py-2.5 text-sm">
            <span className="font-semibold">{u.name}</span>
            <span className="text-ink-soft">{u.email}</span>
            {u.id !== me.id && (
              <button type="button" onClick={() => window.confirm(`Ta heq aksesin për ${u.email}?`) && del.mutate(u.id)} className="ml-auto text-ink-mute hover:text-red-700" aria-label="Fshi">
                <Trash2 className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-4 grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault()
          add.mutate()
        }}
      >
        <Input placeholder="Emri" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required className="h-10 rounded-xl" />
        <Input placeholder="Email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required className="h-10 rounded-xl" />
        <Input placeholder="Fjalëkalim (min. 10)" type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={10} className="h-10 rounded-xl" />
        <Button type="submit" variant="outline" disabled={add.isPending}>
          Shto
        </Button>
      </form>
      {add.error && <p className="mt-2 text-sm text-destructive">{add.error.message}</p>}
    </Card>
  )
}

function Password() {
  const [f, setF] = useState({ current: '', next: '' })
  const m = useMutation({
    mutationFn: () => unwrap(admin.users.me.password.$put({ json: f })),
    onSuccess: () => {
      toast.success('Fjalëkalimi u ndryshua')
      setF({ current: '', next: '' })
    },
  })
  return (
    <Card title="Ndrysho fjalëkalimin tënd">
      <form
        className="grid gap-2 md:grid-cols-[1fr_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault()
          m.mutate()
        }}
      >
        <Input type="password" autoComplete="current-password" placeholder="Fjalëkalimi aktual" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required className="h-10 rounded-xl" />
        <Input type="password" autoComplete="new-password" placeholder="I riu (min. 10)" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required minLength={10} className="h-10 rounded-xl" />
        <Button type="submit" variant="outline" disabled={m.isPending}>
          Ndrysho
        </Button>
      </form>
      {m.error && <p className="mt-2 text-sm text-destructive">{m.error.message}</p>}
    </Card>
  )
}
