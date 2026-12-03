import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { Logo } from '#/components/brand/logo'
import { SeedField } from '#/components/brand/seed'
import { Field } from '#/components/shop/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { admin } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'

export const Route = createFileRoute('/admin_/hyrje')({
  ssr: false,
  validateSearch: z.object({ pas: z.string().optional() }),
  head: () => ({ meta: [{ title: 'Hyrje · Paneli' }, { name: 'robots', content: 'noindex' }] }),
  component: Login,
})

function Login() {
  const { pas } = Route.useSearch()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const m = useMutation({
    mutationFn: (json: { email: string; password: string }) => unwrap(admin.login.$post({ json })),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin', 'me'] })
      const target = pas && pas.startsWith('/admin') ? pas : '/admin'
      await navigate({ to: target })
    },
  })
  return (
    <div className="relative grid min-h-svh place-items-center overflow-hidden px-5">
      <SeedField className="pointer-events-none absolute inset-0" />
      <form
        className="relative w-full max-w-sm animate-fade-up rounded-[1.6rem] border border-line bg-paper/90 p-7 shadow-[0_30px_80px_-40px_rgba(43,36,36,0.4)] backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          m.mutate({ email: String(f.get('email')), password: String(f.get('password')) })
        }}
      >
        <Logo className="mx-auto w-[150px]" />
        <h1 className="mt-6 text-center font-display text-3xl">Paneli i menaxhimit</h1>
        <div className="mt-6 space-y-4">
          <Field label="Email">
            <Input name="email" type="email" required autoComplete="username" className="h-12 rounded-xl" />
          </Field>
          <Field label="Fjalëkalimi">
            <Input name="password" type="password" required autoComplete="current-password" className="h-12 rounded-xl" />
          </Field>
          {m.error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {m.error.message}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={m.isPending}>
            {m.isPending ? 'Po hyhet…' : 'Hyr'}
          </Button>
        </div>
      </form>
    </div>
  )
}
