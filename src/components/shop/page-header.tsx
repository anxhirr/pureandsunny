import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

export function PageHeader({ eyebrow, title, intro, crumb, children }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; crumb?: string; children?: ReactNode }) {
  return (
    <header className="mx-auto max-w-[1400px] px-5 pt-8 md:px-8 md:pt-12">
      {crumb && (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-ink-mute">
          <Link to="/" className="hover:text-ink">
            Kryefaqja
          </Link>
          <ChevronRight className="size-3" />
          <span className="text-ink-soft" aria-current="page">
            {crumb}
          </span>
        </nav>
      )}
      <div className="mt-6 max-w-3xl">
        {eyebrow && <p className="eyebrow animate-fade-up">{eyebrow}</p>}
        <h1 className="mt-2 animate-fade-up text-[2.8rem] leading-[1] [animation-delay:60ms] md:text-[4.2rem]">{title}</h1>
        {intro && <div className="mt-5 max-w-2xl animate-fade-up leading-relaxed text-ink-soft [animation-delay:120ms]">{intro}</div>}
        {children}
      </div>
    </header>
  )
}
