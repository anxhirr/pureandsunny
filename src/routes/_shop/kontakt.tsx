import { createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { AtSign, Clock, MapPin, MessageCircle, Phone } from 'lucide-react'
import { PageHeader } from '#/components/shop/page-header'
import { FadeIn } from '#/components/shop/reveal'
import { siteQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_shop/kontakt')({
  head: () => seo({ title: 'Kontakt', description: 'Na kontaktoni në telefon, WhatsApp ose Instagram.', path: '/kontakt' }),
  component: Contact,
})

function Contact() {
  const { data } = useSuspenseQuery(siteQuery())
  const { business: b, social: s } = data.settings
  const wa = b.whatsapp.replace(/\D/g, '')
  const cards = [
    b.whatsapp && { icon: MessageCircle, title: 'WhatsApp', text: 'Mënyra më e shpejtë për të na shkruar', href: `https://wa.me/${wa}`, cta: 'Shkruani tani' },
    b.phone && { icon: Phone, title: 'Telefon', text: b.phone, href: `tel:${b.phone.replace(/\s/g, '')}`, cta: 'Telefononi' },
    s.instagram && { icon: AtSign, title: 'Instagram', text: '@pureandsunny · @pureandsunny.aromatherapy', href: s.instagram, cta: 'Na ndiqni' },
  ].filter(Boolean) as { icon: typeof Phone; title: string; text: string; href: string; cta: string }[]
  return (
    <div className="pb-10">
      <PageHeader eyebrow="Kontakt" title="Le të flasim" crumb="Kontakt" intro="Pyetje për një produkt, porosi të personalizuara apo dhurata për evente? Na shkruani — u përgjigjemi brenda ditës." />
      <div className="mx-auto mt-12 grid max-w-[1400px] gap-4 px-5 md:grid-cols-3 md:px-8">
        {cards.map(({ icon: Icon, ...c }, i) => (
          <FadeIn key={c.title} delay={i * 60}>
            <a
              href={c.href}
              target={c.href.startsWith('http') ? '_blank' : undefined}
              rel="noreferrer"
              className="group flex h-full flex-col rounded-[1.4rem] border border-line p-6 transition-colors hover:border-ink/30 hover:bg-paper-2/50"
            >
              <Icon className="size-6 text-blush-deep" strokeWidth={1.4} />
              <h2 className="mt-6 font-display text-3xl">{c.title}</h2>
              <p className="mt-1 text-sm text-ink-soft">{c.text}</p>
              <span className="mt-auto pt-6 text-sm font-semibold underline-offset-4 group-hover:underline">{c.cta} →</span>
            </a>
          </FadeIn>
        ))}
      </div>
      <div className="mx-auto mt-4 grid max-w-[1400px] gap-4 px-5 md:grid-cols-2 md:px-8">
        <div className="flex items-start gap-4 rounded-[1.4rem] bg-paper-2/70 p-6">
          <MapPin className="mt-0.5 size-5 shrink-0 text-blush-deep" strokeWidth={1.5} />
          <div>
            <p className="font-semibold">Punishtja</p>
            <p className="mt-1 text-sm text-ink-soft">{b.address ? `${b.address}, ${b.city}` : `${b.city} — adresa jepet me takim`}</p>
            {b.mapUrl && (
              <a href={b.mapUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">
                Hap në hartë
              </a>
            )}
          </div>
        </div>
        <div className="flex items-start gap-4 rounded-[1.4rem] bg-paper-2/70 p-6">
          <Clock className="mt-0.5 size-5 shrink-0 text-blush-deep" strokeWidth={1.5} />
          <div>
            <p className="font-semibold">Orari</p>
            <p className="mt-1 text-sm text-ink-soft">{b.hours}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
