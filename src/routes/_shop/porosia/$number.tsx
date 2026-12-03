import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { SeedField } from '#/components/brand/seed'
import { OrderView } from '#/components/shop/order-view'
import { Button } from '#/components/ui/button'
import { useHydrated } from '#/hooks/use-hydrated'
import { lastOrderPhone } from '#/lib/last-order'
import { trackQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_shop/porosia/$number')({
  head: () => seo({ title: 'Porosia u mor', noindex: true }),
  component: Confirmation,
})

function Confirmation() {
  const { number } = Route.useParams()
  const hydrated = useHydrated()
  const [phone, setPhone] = useState<string | null>(null)
  useEffect(() => setPhone(lastOrderPhone(number)), [number])
  const { data } = useQuery({ ...trackQuery(number, phone ?? ''), enabled: !!phone })

  return (
    <div className="pb-10">
      <section className="relative overflow-hidden">
        <SeedField className="pointer-events-none absolute inset-0" count={6} />
        <div className="relative mx-auto max-w-2xl px-5 pt-14 pb-12 text-center md:pt-20">
          <SuccessMark />
          <p className="eyebrow mt-8 animate-fade-up [animation-delay:300ms]">Porosia u mor</p>
          <h1 className="mt-3 animate-fade-up text-[2.8rem] leading-[1] [animation-delay:360ms] md:text-[4rem]">
            Faleminderit{data ? `, ${data.customerName.split(' ')[0]}` : ''}!
          </h1>
          <p className="mx-auto mt-5 max-w-md animate-fade-up leading-relaxed text-ink-soft [animation-delay:420ms]">
            Do t'ju telefonojmë së shpejti për ta konfirmuar. Pagesa bëhet kur ta merrni porosinë.
          </p>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(number)
              toast.success('Numri u kopjua')
            }}
            className="mt-7 inline-flex animate-fade-up items-center gap-3 rounded-full border border-ink/15 bg-paper px-5 py-2.5 [animation-delay:480ms] hover:border-ink/40"
          >
            <span className="text-sm text-ink-soft">Nr. i porosisë</span>
            <span className="font-mono font-semibold tracking-wide">{number}</span>
            <Copy className="size-3.5 text-ink-mute" />
          </button>
          <p className="mt-3 text-xs text-ink-mute">Ruajeni këtë numër për të gjurmuar porosinë.</p>
        </div>
      </section>
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        {data ? (
          <OrderView order={data} />
        ) : hydrated && !phone ? (
          <div className="mx-auto max-w-md text-center">
            <Button asChild>
              <Link to="/gjurmo-porosine" search={{ nr: number }}>
                Shiko detajet e porosisë
              </Link>
            </Button>
          </div>
        ) : (
          <div className="h-64" />
        )}
      </div>
    </div>
  )
}

/** Circle + tick drawn with stroke-dashoffset (one-shot, honours reduced motion via global rule). */
function SuccessMark() {
  return (
    <svg viewBox="0 0 64 64" className="mx-auto size-20 text-ink" aria-hidden>
      <circle cx="32" cy="32" r="30" fill="var(--blush-soft)" className="animate-fade-in" />
      <circle
        cx="32"
        cy="32"
        r="30"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="190"
        strokeDashoffset="190"
        style={{ animation: 'draw 700ms var(--ease-out) forwards' }}
      />
      <path
        d="M20 33 l8 8 l16 -18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="40"
        strokeDashoffset="40"
        style={{ animation: 'draw 400ms 450ms var(--ease-out) forwards' }}
      />
    </svg>
  )
}
