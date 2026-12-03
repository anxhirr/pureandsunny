const SITE = 'Pure & Sunny'
export const SITE_URL = (typeof process !== 'undefined' && process.env?.PUBLIC_SITE_URL) || 'https://pureandsunny.com'

/** Builds <head> meta for a page. `image` is an upload id or absolute URL. */
export function seo({
  title,
  description,
  image,
  path,
  type = 'website',
  noindex,
}: {
  title?: string
  description?: string
  image?: string | null
  path?: string
  type?: string
  noindex?: boolean
}) {
  const full = title ? `${title} · ${SITE}` : `${SITE} — Handmade with love`
  const img = image ? (image.startsWith('http') ? image : `${SITE_URL}/uploads/${image}/1440.webp`) : `${SITE_URL}/brand/og.jpg`
  const meta = [
    { title: full },
    ...(description ? [{ name: 'description', content: description }, { property: 'og:description', content: description }] : []),
    { property: 'og:title', content: full },
    { property: 'og:type', content: type },
    { property: 'og:image', content: img },
    { property: 'og:site_name', content: SITE },
    { property: 'og:locale', content: 'sq_AL' },
    { name: 'twitter:card', content: 'summary_large_image' },
    ...(path ? [{ property: 'og:url', content: `${SITE_URL}${path}` }] : []),
    ...(noindex ? [{ name: 'robots', content: 'noindex' }] : []),
  ]
  const links = path ? [{ rel: 'canonical', href: `${SITE_URL}${path}` }] : []
  return { meta, links }
}

export function jsonLd(data: unknown) {
  return { type: 'application/ld+json', children: JSON.stringify(data) }
}
