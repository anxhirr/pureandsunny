import { createFileRoute, notFound } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Markdown } from '#/components/shop/markdown'
import { PageHeader } from '#/components/shop/page-header'
import { ApiError } from '#/lib/api'
import { formatDate } from '#/lib/format'
import { pageQuery } from '#/lib/queries'
import { seo } from '#/lib/seo'

export const Route = createFileRoute('/_shop/info/$slug')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(pageQuery(params.slug)).catch((e) => {
      if (e instanceof ApiError && e.status === 404) throw notFound()
      throw e
    }),
  head: ({ loaderData, params }) => seo({ title: loaderData?.title, path: `/info/${params.slug}` }),
  component: InfoPage,
})

function InfoPage() {
  const { slug } = Route.useParams()
  const { data: page } = useSuspenseQuery(pageQuery(slug))
  return (
    <article className="pb-10">
      <PageHeader title={page.title} crumb={page.title} intro={<p className="text-xs text-ink-mute">Përditësuar më {formatDate(page.updatedAt)}</p>} />
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        <Markdown source={page.body} className="mt-10 max-w-2xl" />
      </div>
    </article>
  )
}
