import { createFileRoute } from '@tanstack/react-router'
import { and, eq, ne } from 'drizzle-orm'
import { db } from '#/db'
import { categories, pages, products, workshops } from '#/db/schema'
import { SITE_URL } from '#/lib/seo'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const [prods, cats, pgs, ws] = await Promise.all([
          db.select({ slug: products.slug, at: products.updatedAt }).from(products).where(and(eq(products.status, 'active'), eq(products.isGiftCard, false))),
          db.select({ slug: categories.slug, at: categories.updatedAt }).from(categories).where(eq(categories.isActive, true)),
          db.select({ slug: pages.slug, at: pages.updatedAt }).from(pages).where(and(eq(pages.isPublished, true), ne(pages.slug, 'rreth-nesh'))),
          db.select({ slug: workshops.slug, at: workshops.updatedAt }).from(workshops).where(eq(workshops.status, 'published')),
        ])
        const urls: { loc: string; at?: Date }[] = [
          ...['/', '/dyqani', '/rreth-nesh', '/kontakt', '/workshops', '/gift-cards'].map((loc) => ({ loc })),
          ...cats.map((c) => ({ loc: `/kategoria/${c.slug}`, at: c.at })),
          ...prods.map((p) => ({ loc: `/produkt/${p.slug}`, at: p.at })),
          ...ws.map((w) => ({ loc: `/workshops/${w.slug}`, at: w.at })),
          ...pgs.map((p) => ({ loc: `/info/${p.slug}`, at: p.at })),
        ]
        const body =
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          urls
            .map((u) => `  <url><loc>${esc(SITE_URL + u.loc)}</loc>${u.at ? `<lastmod>${u.at.toISOString().slice(0, 10)}</lastmod>` : ''}</url>`)
            .join('\n') +
          '\n</urlset>\n'
        return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } })
      },
    },
  },
})
