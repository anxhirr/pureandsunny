import { Link } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { siteQuery } from '#/lib/queries'
import { Logo } from '../brand/logo'
import { SeedField } from '../brand/seed'

export function Footer() {
  const { data } = useSuspenseQuery(siteQuery())
  const { business: b, social: s } = data.settings
  const year = new Date().getFullYear()
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-paper-2/60">
      <SeedField className="pointer-events-none absolute inset-0 opacity-60" count={4} />
      <div className="relative mx-auto grid max-w-[1400px] gap-12 px-5 pt-16 pb-10 md:grid-cols-[1.3fr_1fr_1fr_1fr] md:px-8">
        <div className="max-w-sm">
          <Logo className="w-[170px]" />
          <p className="mt-5 text-sm leading-relaxed text-ink-soft">
            Kozmetikë natyrale, qirinj artizanalë dhe objekte dekorative, të bëra me dorë në Shqipëri.
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            {[
              [s.instagram, 'Instagram'],
              [s.instagramAroma, 'IG Aromatherapy'],
              [s.facebook, 'Facebook'],
              [s.tiktok, 'TikTok'],
            ]
              .filter(([href]) => href)
              .map(([href, label]) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" className="rounded-full border border-ink/15 px-3 py-1.5 transition-colors hover:border-ink">
                  {label}
                </a>
              ))}
          </div>
        </div>
        <FooterCol title="Dyqani">
          {data.categories.map((c) => (
            <Link key={c.id} to="/kategoria/$slug" params={{ slug: c.slug }}>
              {c.name}
            </Link>
          ))}
          <Link to="/gift-cards">Gift Cards</Link>
          <Link to="/workshops">Workshops</Link>
        </FooterCol>
        <FooterCol title="Ndihmë">
          <Link to="/gjurmo-porosine">Gjurmo porosinë</Link>
          <Link to="/info/$slug" params={{ slug: 'dergesa' }}>Dërgesa</Link>
          <Link to="/info/$slug" params={{ slug: 'kthimet' }}>Kthimet</Link>
          <Link to="/info/$slug" params={{ slug: 'kushtet' }}>Kushtet e shitjes</Link>
          <Link to="/info/$slug" params={{ slug: 'privatesia' }}>Privatësia</Link>
        </FooterCol>
        <FooterCol title="Kontakt">
          {b.phone && <a href={`tel:${b.phone.replace(/\s/g, '')}`}>{b.phone}</a>}
          {b.whatsapp && (
            <a href={`https://wa.me/${b.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          )}
          {b.email && <a href={`mailto:${b.email}`}>{b.email}</a>}
          {b.address && <span>{b.address}</span>}
          {b.hours && <span>{b.hours}</span>}
          <Link to="/kontakt">Na shkruani</Link>
        </FooterCol>
      </div>
      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-2 border-t border-line px-5 py-6 text-xs text-ink-mute md:flex-row md:items-center md:justify-between md:px-8">
        <p>
          © {year} {b.legalName || b.name}
          {b.nipt && ` · NIPT ${b.nipt}`}
          {b.address && ` · ${b.address}, ${b.city}`}
        </p>
        <p>Pagesë në dorëzim · Dërgesa në Shqipëri, Kosovë dhe Maqedoni të Veriut</p>
      </div>
    </footer>
  )
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow">{title}</p>
      <div className="mt-4 flex flex-col gap-2.5 text-sm text-ink-soft [&_a]:w-fit [&_a]:transition-colors [&_a:hover]:text-ink">{children}</div>
    </div>
  )
}
