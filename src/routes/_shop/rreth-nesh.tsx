import { Link, createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Seed, SeedField } from '#/components/brand/seed'
import { Markdown } from '#/components/shop/markdown'
import { Picture, type Img } from '#/components/shop/picture'
import { FadeIn, Reveal } from '#/components/shop/reveal'
import { Button } from '#/components/ui/button'
import { homeQuery, pageQuery, siteQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_shop/rreth-nesh')({
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(pageQuery('rreth-nesh')), context.queryClient.ensureQueryData(homeQuery())]),
  head: () =>
    seo({
      title: 'Rreth nesh',
      description: 'Pure & Sunny: kozmetikë natyrale, qirinj dhe dekor shtëpie, bërë me dorë në Shqipëri.',
      path: '/rreth-nesh',
    }),
  component: About,
})

function About() {
  const { data: page } = useSuspenseQuery(pageQuery('rreth-nesh'))
  const { data: home } = useSuspenseQuery(homeQuery())
  const { data: site } = useSuspenseQuery(siteQuery())
  const media = home.media as Record<string, Img>
  const s = site.settings
  const story = s.story.image ? media[s.story.image] : undefined
  const hero = s.hero.image ? media[s.hero.image] : undefined
  const gallery = s.seasonal.images.map((id) => media[id]).filter((x): x is Img => !!x)
  return (
    <>
      <section className="relative overflow-hidden">
        <SeedField className="pointer-events-none absolute inset-0" count={5} />
        <div className="relative mx-auto max-w-[1400px] px-5 pt-14 pb-16 text-center md:px-8 md:pt-24">
          <Seed className="mx-auto w-9 animate-fade-up text-blush-deep" />
          <p className="eyebrow mt-6 animate-fade-up">Handmade with love</p>
          <h1 className="mx-auto mt-4 max-w-4xl animate-fade-up text-[3rem] leading-[0.98] [animation-delay:80ms] md:text-[5.2rem]">
            {s.story.title.split(' ').slice(0, -2).join(' ')} <em className="text-blush-deep">{s.story.title.split(' ').slice(-2).join(' ')}</em>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl animate-fade-up text-[1.05rem] leading-relaxed text-ink-soft [animation-delay:160ms]">{s.story.text}</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-[1400px] gap-4 px-5 md:grid-cols-[1.2fr_1fr] md:px-8">
        {story && (
          <Reveal>
            <Picture image={story} sizes="(min-width: 768px) 55vw, 100vw" priority className="aspect-[4/3] rounded-[2rem] md:aspect-auto md:h-full" />
          </Reveal>
        )}
        {hero && (
          <Reveal>
            <Picture image={hero} sizes="(min-width: 768px) 45vw, 100vw" className="aspect-[4/5] rounded-[2rem]" />
          </Reveal>
        )}
      </div>
      <section className="mx-auto max-w-[1400px] px-5 pt-20 md:px-8">
        <FadeIn className="mx-auto max-w-2xl">
          <Markdown source={page.body} />
        </FadeIn>
      </section>
      {gallery.length > 0 && (
        <div className="mx-auto mt-20 grid max-w-[1400px] grid-cols-2 gap-3 px-5 md:grid-cols-4 md:px-8">
          {gallery.map((g, i) => (
            <Reveal key={g.id} className={i % 2 ? 'md:mt-12' : ''}>
              <Picture image={g} sizes="(min-width: 768px) 24vw, 48vw" className="aspect-[3/4] rounded-[1.4rem]" />
            </Reveal>
          ))}
        </div>
      )}
      <section className="mx-auto max-w-[1400px] px-5 pt-20 text-center md:px-8">
        <h2 className="text-[2.2rem] md:text-[3rem]">Gati për diçka të bërë me dorë?</h2>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/dyqani">
              Shko te dyqani <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/workshops">Workshops</Link>
          </Button>
        </div>
      </section>
    </>
  )
}
