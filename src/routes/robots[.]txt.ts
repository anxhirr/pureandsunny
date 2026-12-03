import { createFileRoute } from '@tanstack/react-router'
import { SITE_URL } from '#/lib/seo'

export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: () =>
        new Response(
          [
            'User-agent: *',
            'Allow: /',
            'Disallow: /admin',
            'Disallow: /api/',
            'Disallow: /shporta',
            'Disallow: /checkout',
            'Disallow: /porosia/',
            'Disallow: /gjurmo-porosine',
            'Disallow: /*?*rendit=',
            '',
            `Sitemap: ${SITE_URL}/sitemap.xml`,
            '',
          ].join('\n'),
          { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } },
        ),
    },
  },
})
