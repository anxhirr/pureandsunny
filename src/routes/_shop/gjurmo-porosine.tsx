import { createFileRoute } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { Field } from '#/components/shop/field'
import { OrderView, type TrackedOrder } from '#/components/shop/order-view'
import { PageHeader } from '#/components/shop/page-header'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { api, unwrap } from '#/lib/api'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_shop/gjurmo-porosine')({
  validateSearch: z.object({ nr: z.string().max(30).optional() }),
  head: () => seo({ title: 'Gjurmo porosinë', description: 'Shikoni statusin e porosisë suaj Pure & Sunny.', path: '/gjurmo-porosine' }),
  component: Track,
})

function Track() {
  const { nr } = Route.useSearch()
  const m = useMutation({
    mutationFn: (json: { number: string; phone: string }) => unwrap(api.orders.track.$post({ json })) as Promise<TrackedOrder>,
  })
  return (
    <div className="pb-10">
      <PageHeader
        eyebrow="Porosia ime"
        title="Gjurmo porosinë"
        crumb="Gjurmo porosinë"
        intro="Shkruani numrin e porosisë (p.sh. PS-26-00042) dhe telefonin që përdorët në arkë."
      />
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        <form
          className="mt-10 grid max-w-2xl gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            m.mutate({ number: String(f.get('number')).trim(), phone: String(f.get('phone')).trim() })
          }}
        >
          <Field label="Nr. i porosisë">
            <Input name="number" required defaultValue={nr} placeholder="PS-26-00042" className="h-12 rounded-xl font-mono uppercase" />
          </Field>
          <Field label="Telefoni">
            <Input name="phone" required type="tel" inputMode="tel" autoComplete="tel" className="h-12 rounded-xl" />
          </Field>
          <Button type="submit" size="lg" className="h-12" disabled={m.isPending}>
            {m.isPending ? 'Po kërkohet…' : 'Gjurmo'}
          </Button>
        </form>
        {m.error && (
          <p role="alert" className="mt-4 text-sm font-medium text-destructive">
            {m.error.message}
          </p>
        )}
        {m.data && (
          <div className="mt-14 animate-fade-up">
            <h2 className="mb-8 font-display text-3xl">
              Porosia <span className="font-mono text-2xl">{m.data.number}</span>
            </h2>
            <OrderView order={m.data} />
          </div>
        )}
      </div>
    </div>
  )
}
