import { createFileRoute } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Field } from '#/components/shop/field'
import { GiftCardVisual } from '#/components/shop/gift-card-visual'
import { PageHeader } from '#/components/shop/page-header'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import { cart } from '#/hooks/use-cart'
import { formatLek } from '#/lib/format'
import { seo } from '#/lib/seo'
import { cn } from '#/lib/utils'
import { GIFT_CARD_AMOUNTS } from '#/shared/schemas'

export const Route = createFileRoute('/_shop/gift-cards')({
  head: () =>
    seo({
      title: 'Gift Cards',
      description: 'Gift Card dixhitale Pure & Sunny — dhurata perfekte, e vlefshme për gjithë dyqanin.',
      path: '/gift-cards',
    }),
  component: GiftCards,
})

const STEPS = [
  ['Zgjidhni vlerën', 'Nga 1 000 deri në 100 000 L, me emrin e marrësit dhe një mesazh.'],
  ['Paguani në dorëzim', 'Gift Card-i shtohet në porosi dhe paguhet si çdo artikull tjetër.'],
  ['Merrni kodin', 'Pas pagesës, kodi PSGC shfaqet te faqja “Gjurmo porosinë”. Dërgojeni a printojeni.'],
  ['Përdoreni në arkë', 'Marrësi e vendos kodin në arkë. Bilanci i mbetur ruhet për herën tjetër.'],
] as const

function GiftCards() {
  const [amount, setAmount] = useState<number>(5000)
  const [custom, setCustom] = useState('')
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [qty, setQty] = useState(1)
  const value = custom ? Number(custom) : amount
  const valid = Number.isInteger(value) && value >= 1000 && value <= 100000

  return (
    <div className="pb-10">
      <PageHeader
        eyebrow="Dhurata perfekte"
        title={
          <>
            Gift Card <em className="text-blush-deep">Pure &amp; Sunny</em>
          </>
        }
        crumb="Gift Cards"
        intro="Lërini të zgjedhin vetë sapunët, qirinjtë apo dekorin që u pëlqen. Gift Card-i është dixhital, me kod, dhe vlen për gjithë dyqanin."
      />
      <div className="mx-auto mt-12 grid max-w-[1400px] gap-12 px-5 md:px-8 lg:grid-cols-2 lg:gap-20">
        <div className="flex items-center justify-center rounded-[2rem] bg-blush-soft px-6 py-16 lg:sticky lg:top-28 lg:self-start lg:py-24">
          <GiftCardVisual amount={valid ? value : amount} name={name || undefined} />
        </div>
        <form
          className="space-y-7"
          onSubmit={(e) => {
            e.preventDefault()
            if (!valid) return
            cart.add({ kind: 'giftcard', amount: value, recipientName: name.trim() || undefined, message: message.trim() || undefined, quantity: qty })
            toast.success(`Gift Card ${formatLek(value)} u shtua në shportë`)
          }}
        >
          <fieldset>
            <legend className="mb-3 text-sm font-semibold">Vlera</legend>
            <div className="grid grid-cols-3 gap-2">
              {GIFT_CARD_AMOUNTS.map((a) => {
                const active = !custom && amount === a
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setAmount(a)
                      setCustom('')
                    }}
                    className={cn(
                      'rounded-2xl border py-5 font-display text-2xl tabular-nums transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97]',
                      active ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40',
                    )}
                  >
                    {formatLek(a)}
                  </button>
                )
              })}
            </div>
            <div className="mt-3">
              <Input
                value={custom}
                onChange={(e) => setCustom(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                placeholder="Ose shkruani një vlerë tjetër (1 000 – 100 000 L)"
                aria-label="Vlerë tjetër"
                aria-invalid={!!custom && !valid}
                className="h-12 rounded-xl"
              />
              {custom && !valid && <p className="mt-1.5 text-xs font-medium text-destructive">Vlera duhet të jetë nga 1 000 deri në 100 000 L.</p>}
            </div>
          </fieldset>
          <Field label="Për kë është?" hint="opsionale">
            <Input value={name} onChange={(e) => setName(e.target.value.slice(0, 80))} placeholder="Emri i marrësit" className="h-12 rounded-xl" />
          </Field>
          <Field label="Mesazhi" hint={`${message.length}/300`}>
            <Textarea value={message} onChange={(e) => setMessage(e.target.value.slice(0, 300))} rows={3} placeholder="Gëzuar ditëlindjen! Me dashuri…" className="rounded-xl" />
          </Field>
          <div className="flex gap-3">
            <label className="flex h-12 items-center gap-2 rounded-full border border-ink/15 px-4 text-sm">
              Sasia
              <select value={qty} onChange={(e) => setQty(Number(e.target.value))} className="bg-transparent font-semibold outline-none">
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <Button type="submit" size="lg" className="h-12 flex-1" disabled={!valid}>
              Shto në shportë · {formatLek((valid ? value : 0) * qty)}
            </Button>
          </div>
          <div className="rounded-[1.6rem] border border-line p-6">
            <p className="eyebrow">Si funksionon</p>
            <ol className="mt-5 space-y-5">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-blush-soft text-xs font-bold">{i + 1}</span>
                  <div>
                    <p className="font-semibold">{t}</p>
                    <p className="mt-0.5 text-sm text-ink-soft">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 flex items-center gap-2 text-xs text-ink-mute">
              <Check className="size-3.5" /> E vlefshme për 12 muaj · nuk këmbehet me para
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
