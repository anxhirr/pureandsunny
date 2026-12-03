import { marked } from 'marked'
import { useMemo } from 'react'
import { cn } from '#/lib/utils'

/** Renders admin-authored markdown (pages, workshop descriptions). Raw HTML is escaped. */
export function Markdown({ source, className }: { source: string; className?: string }) {
  const html = useMemo(() => {
    const escaped = source.replace(/</g, '&lt;')
    return marked.parse(escaped, { async: false, gfm: true, breaks: true }) as string
  }, [source])
  return <div className={cn('prose-ps', className)} dangerouslySetInnerHTML={{ __html: html }} />
}
