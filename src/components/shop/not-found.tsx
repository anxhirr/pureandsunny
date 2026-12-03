import { Link } from '@tanstack/react-router'
import { Seed } from '../brand/seed'
import { Button } from '../ui/button'

export function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <Seed className="mb-6 w-10 animate-fade-up text-ink-mute" />
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-5xl">Kjo faqe fluturoi me erën</h1>
      <p className="mt-4 text-ink-soft">Faqja që kërkoni nuk ekziston ose është zhvendosur. Por ka shumë gjëra të bukura në dyqan.</p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link to="/dyqani">Shko te dyqani</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/">Kryefaqja</Link>
        </Button>
      </div>
    </section>
  )
}
