import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useForm, useStore } from '@tanstack/react-form'
import { Banknote, Check, ChevronLeft, Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Seed } from '#/components/brand/seed'
import { Field } from '#/components/shop/field'
import { Picture } from '#/components/shop/picture'
import { Codes, Totals } from '#/components/shop/summary'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import { cart, useCart, useQuote } from '#/hooks/use-cart'
import { useHydrated } from '#/hooks/use-hydrated'
import { ApiError, api, unwrap } from '#/lib/api'
import { formatLek } from '#/lib/format'
import { saveLastOrder } from '#/lib/last-order'
import { shippingZonesQuery, siteQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'
import { cn } from '#/lib/utils'
import { COUNTRIES, checkoutInput } from '#/shared/schemas'

export const Route = createFileRoute('/_shop/checkout')({
  loader: ({ context }) => context.queryClient.ensureQueryData(shippingZonesQuery()),
  head: () => seo({ title: 'Arka', path: '/checkout', noindex: true }),
  component: CheckoutPage,
})

type Country = (typeof COUNTRIES)[number]['code']
type Values = {
  customerName: string
  phone: string
  email: string
  country: Country
  city: string
  address: string
  notes: string
  acceptTerms: boolean
}
const DRAFT_KEY = 'ps-checkout-draft'
const EMPTY: Values = { customerName: '', phone: '', email: '', country: 'AL', city: '', address: '', notes: '', acceptTerms: false }

function loadDraft(): Values {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY)
    return raw ? { ...EMPTY, ...JSON.parse(raw), acceptTerms: false } : EMPTY
  } catch {
    return EMPTY
  }
}

function CheckoutPage() {
  const hydrated = useHydrated()
  const { lines } = useCart()
  if (!hydrated) return <div className="min-h-[70vh]" />
  if (!lines.length)
    return (
      <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
        <Seed className="w-10 text-ink-mute" />
        <h1 className="mt-6 text-5xl">Shporta është bosh</h1>
        <Button asChild size="lg" className="mt-8">
          <Link to="/dyqani">Shko te dyqani</Link>
        </Button>
      </section>
    )
  return <CheckoutForm />
}

function CheckoutForm() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const state = useCart()
  const { data: zones } = useSuspenseQuery(shippingZonesQuery())
  const { data: site } = useSuspenseQuery(siteQuery())
  const [serverError, setServerError] = useState<string | null>(null)

  const submit = useMutation({
    mutationFn: (v: Values) =>
      unwrap(
        api.checkout.$post({
          json: {
            ...v,
            acceptTerms: true,
            email: v.email || undefined,
            notes: v.notes || undefined,
            lines: state.lines,
            giftWrap: state.giftWrap,
            giftMessage: state.giftWrap ? state.giftMessage || undefined : undefined,
            discountCode: state.discountCode || undefined,
            giftCardCode: state.giftCardCode || undefined,
          },
        }),
      ),
  })

  const form = useForm({
    defaultValues: loadDraft(),
    validators: {
      onSubmit: ({ value }) => {
        const r = checkoutInput.safeParse({ ...value, lines: state.lines, email: value.email || undefined, acceptTerms: value.acceptTerms || undefined })
        if (r.success) return undefined
        const fields: Record<string, string> = {}
        for (const i of r.error.issues) {
          const k = String(i.path[0])
          if (k in EMPTY && !fields[k]) fields[k] = i.message
        }
        return { fields }
      },
    },
    onSubmit: async ({ value }) => {
      setServerError(null)
      try {
        const res = await submit.mutateAsync(value)
        saveLastOrder(res.number, value.phone)
        sessionStorage.removeItem(DRAFT_KEY)
        cart.clear()
        await navigate({ to: '/porosia/$number', params: { number: res.number } })
      } catch (e) {
        setServerError(e instanceof ApiError ? e.message : 'Porosia nuk u dërgua. Kontrolloni lidhjen dhe provoni sërish.')
        void qc.invalidateQueries({ queryKey: ['quote'] })
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    },
  })

  // Persist the draft for this tab so a refresh doesn't lose typed details.
  const values = useStore(form.store, (s) => s.values)
  useEffect(() => {
    const { acceptTerms: _, ...rest } = values
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(rest))
  }, [values])

  const [city, setCity] = useState(values.city)
  useEffect(() => {
    const t = setTimeout(() => setCity(values.city), 400)
    return () => clearTimeout(t)
  }, [values.city])
  const { data: quote, isFetching } = useQuote({ country: values.country, city: city || undefined })

  const countryZones = zones.filter((z) => z.country === values.country)
  const cities = [...new Set(countryZones.flatMap((z) => z.cities))]
  const baseRate = (c: Country) => {
    const zs = zones.filter((z) => z.country === c)
    return zs.length ? Math.min(...zs.map((z) => z.rate)) : null
  }

  return (
    <div className="mx-auto max-w-[1400px] px-5 pt-6 pb-10 md:px-8 md:pt-10">
      <Link to="/shporta" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
        <ChevronLeft className="size-4" /> Kthehu te shporta
      </Link>
      <h1 className="mt-4 text-[2.8rem] leading-none md:text-[4rem]">Arka</h1>
      <p className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
        <Lock className="size-3.5" /> Pa llogari, pa kartë — paguani kur ta merrni porosinë.
      </p>

      {serverError && (
        <div role="alert" className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive">
          {serverError}
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          const el = e.currentTarget
          void form.handleSubmit().then(() => {
            // Take the customer straight to the first field that needs fixing.
            const bad = el.querySelector<HTMLElement>('[aria-invalid="true"]')
            if (!bad) return
            bad.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })
            bad.focus({ preventScroll: true })
          })
        }}
        className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16"
      >
        <div className="space-y-10">
          <Section n={1} title="Kontakti">
            <form.Field name="customerName">
              {(f) => (
                <Field label="Emri dhe mbiemri" error={f.state.meta.errors[0] as string | undefined}>
                  <Input
                    value={f.state.value}
                    onChange={(e) => f.handleChange(e.target.value)}
                    onBlur={f.handleBlur}
                    autoComplete="name"
                    className="h-12 rounded-xl"
                    aria-invalid={f.state.meta.errors.length > 0}
                  />
                </Field>
              )}
            </form.Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <form.Field name="phone">
                {(f) => (
                  <Field label="Telefoni" hint="Korrieri ju telefonon para dorëzimit" error={f.state.meta.errors[0] as string | undefined}>
                    <Input
                      value={f.state.value}
                      onChange={(e) => f.handleChange(e.target.value)}
                      onBlur={f.handleBlur}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="06X XXX XXXX"
                      className="h-12 rounded-xl"
                      aria-invalid={f.state.meta.errors.length > 0}
                    />
                  </Field>
                )}
              </form.Field>
              <form.Field name="email">
                {(f) => (
                  <Field label="Email" hint="opsional" error={f.state.meta.errors[0] as string | undefined}>
                    <Input
                      value={f.state.value}
                      onChange={(e) => f.handleChange(e.target.value)}
                      onBlur={f.handleBlur}
                      type="email"
                      autoComplete="email"
                      className="h-12 rounded-xl"
                      aria-invalid={f.state.meta.errors.length > 0}
                    />
                  </Field>
                )}
              </form.Field>
            </div>
          </Section>

          <Section n={2} title="Dërgesa">
            <form.Field name="country">
              {(f) => (
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Shteti</legend>
                  <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
                    {COUNTRIES.map((c) => {
                      const active = f.state.value === c.code
                      const rate = baseRate(c.code)
                      return (
                        <button
                          key={c.code}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => f.handleChange(c.code)}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm transition-colors',
                            active ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40',
                          )}
                        >
                          <span className="font-medium">{c.name}</span>
                          {rate != null && <span className={cn('text-xs tabular-nums', active ? 'text-paper/70' : 'text-ink-mute')}>nga {formatLek(rate)}</span>}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              )}
            </form.Field>
            <form.Field name="city">
              {(f) => (
                <Field label="Qyteti" error={f.state.meta.errors[0] as string | undefined}>
                  <Input
                    value={f.state.value}
                    onChange={(e) => f.handleChange(e.target.value)}
                    onBlur={f.handleBlur}
                    list="cities"
                    autoComplete="address-level2"
                    className="h-12 rounded-xl"
                    aria-invalid={f.state.meta.errors.length > 0}
                  />
                  <datalist id="cities">
                    {cities.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </Field>
              )}
            </form.Field>
            <form.Field name="address">
              {(f) => (
                <Field label="Adresa" hint="Rruga, pallati, kati, pika referimi" error={f.state.meta.errors[0] as string | undefined}>
                  <Textarea
                    value={f.state.value}
                    onChange={(e) => f.handleChange(e.target.value)}
                    onBlur={f.handleBlur}
                    autoComplete="street-address"
                    rows={2}
                    className="rounded-xl"
                    aria-invalid={f.state.meta.errors.length > 0}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="notes">
              {(f) => (
                <Field label="Shënime për porosinë" hint="opsionale">
                  <Textarea value={f.state.value} onChange={(e) => f.handleChange(e.target.value)} rows={2} maxLength={500} className="rounded-xl" />
                </Field>
              )}
            </form.Field>
            {quote?.zone && (
              <p className="flex items-center gap-2 rounded-xl bg-paper-2/80 px-4 py-3 text-sm">
                <Check className="size-4 text-blush-deep" />
                <span>
                  {quote.zone.name}: <strong>{quote.shipping === 0 ? 'falas' : formatLek(quote.shipping)}</strong>
                  {quote.zone.etaText && <span className="text-ink-soft"> · {quote.zone.etaText}</span>}
                </span>
              </p>
            )}
          </Section>

          <Section n={3} title="Pagesa">
            <div className="flex items-start gap-4 rounded-xl border border-ink bg-paper px-4 py-4">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ink">
                <span className="size-2 rounded-full bg-paper" />
              </span>
              <div className="flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  <Banknote className="size-4" /> Pagesë në dorëzim
                </p>
                <p className="mt-1 text-sm text-ink-soft">{site.settings.checkout.codNote}</p>
              </div>
            </div>
          </Section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[1.6rem] bg-paper-2/70 p-6">
            <h2 className="font-display text-3xl">Porosia juaj</h2>
            <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1">
              {quote?.lines.map((l) => (
                <li key={l.key} className="flex gap-3">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-paper">
                    {l.image ? <Picture image={l.image} sizes="64px" className="size-full" /> : <div className="size-full bg-blush-soft" />}
                    <span className="absolute -top-0 -right-0 grid size-5 place-items-center rounded-bl-lg bg-ink text-[0.65rem] font-bold text-paper">{l.quantity}</span>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium leading-tight">{l.name}</p>
                    {l.options.map((o) => (
                      <p key={o.group} className="text-xs text-ink-soft">
                        {o.group}: {o.value}
                      </p>
                    ))}
                    {l.error && <p className="text-xs font-medium text-destructive">{l.error}</p>}
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{formatLek(l.unitPrice * l.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-line pt-5">
              <Codes quote={quote} />
            </div>
            {quote && <Totals t={quote} shippingLabel={quote.zone ? quote.zone.name : null} className={cn('mt-6 transition-opacity', isFetching && 'opacity-60')} />}

            <form.Field name="acceptTerms">
              {(f) => (
                <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={f.state.value}
                    onChange={(e) => f.handleChange(e.target.checked)}
                    className="mt-0.5 size-4 accent-[var(--ink)]"
                    aria-invalid={f.state.meta.errors.length > 0}
                  />
                  <span>
                    Pranoj{' '}
                    <Link to="/info/$slug" params={{ slug: 'kushtet' }} target="_blank" className="underline underline-offset-4">
                      kushtet e shitjes
                    </Link>{' '}
                    dhe{' '}
                    <Link to="/info/$slug" params={{ slug: 'privatesia' }} target="_blank" className="underline underline-offset-4">
                      politikën e privatësisë
                    </Link>
                    .
                    {f.state.meta.errors[0] && <span className="mt-1 block text-xs font-medium text-destructive">{f.state.meta.errors[0] as string}</span>}
                  </span>
                </label>
              )}
            </form.Field>

            <form.Subscribe selector={(s) => s.isSubmitting}>
              {(submitting) => (
                <Button type="submit" size="lg" className="mt-6 h-14 w-full text-base" disabled={submitting || !quote || quote.hasErrors}>
                  {submitting ? 'Po dërgohet…' : `Konfirmo porosinë${quote ? ` · ${formatLek(quote.total)}` : ''}`}
                </Button>
              )}
            </form.Subscribe>
            {quote?.hasErrors && <p className="mt-3 text-center text-xs text-destructive">Disa artikuj kanë nevojë për vëmendje. Kthehuni te shporta.</p>}
          </div>
        </aside>
      </form>
    </div>
  )
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="flex items-center gap-3 font-display text-[1.9rem]">
        <span className="grid size-8 place-items-center rounded-full border border-ink/20 font-sans text-sm font-semibold">{n}</span>
        {title}
      </h2>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  )
}

