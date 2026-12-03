/**
 * Seeds an empty database with the Pure & Sunny catalog, settings and first admin.
 *   bun scripts/seed.ts            (refuses to run if products already exist)
 *   bun scripts/seed.ts --force    (wipes catalog/content tables first; keeps orders)
 * Requires `bun scripts/process-images.ts` to have produced uploads/manifest.json.
 */
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { sql } from 'drizzle-orm'
import { db, client } from '../src/db'
import {
  adminUsers,
  categories,
  mediaAssets,
  pages,
  productCategories,
  productImages,
  productOptionGroups,
  productOptionValues,
  products,
  settings,
  shippingZones,
} from '../src/db/schema'
import { slugify } from '../src/lib/slug'
import { uploadsDir } from '../src/server/services/images'
import { DEFAULT_SETTINGS, type SiteSettings } from '../src/shared/settings'
import { CATEGORIES, HOME_IMAGES, PAGES, PRODUCTS, SHIPPING_ZONES } from './seed-data'

type Img = { id: string; width: number; height: number; blur: string }
const manifest: Record<string, Img> = await Bun.file(path.join(uploadsDir(), 'manifest.json')).json()
// Same ordering as scripts/contact-sheet.ts so photo numbers match the sheets.
const photos = Object.entries(manifest)
  .filter(([k]) => !k.startsWith('pure-and-sunny'))
  .sort(([a], [b]) => a.localeCompare(b))
const photo = (n: number) => {
  const p = photos[n - 1]
  if (!p) throw new Error(`Photo #${n} not found`)
  return p[1]
}

const force = process.argv.includes('--force')
const [{ n }] = (await db.select({ n: sql<number>`count(*)::int` }).from(products)) as [{ n: number }]
if (n > 0 && !force) {
  console.log('Database already has products. Use --force to reseed the catalog.')
  await client.end()
  process.exit(0)
}

await db.transaction(async (tx) => {
  if (force) {
    await tx.execute(sql`truncate product_option_values, product_option_groups, product_images, product_categories, reviews restart identity cascade`)
    await tx.execute(sql`delete from products where id not in (select product_id from order_items where product_id is not null)`)
    await tx.execute(sql`truncate categories, shipping_zones, pages restart identity cascade`)
  }

  // Media library: register every processed photo so the admin can pick from them.
  const all = photos.map(([name, img]) => ({ id: img.id, originalName: name, width: img.width, height: img.height, blur: img.blur }))
  for (let i = 0; i < all.length; i += 100) await tx.insert(mediaAssets).values(all.slice(i, i + 100)).onConflictDoNothing()

  // Categories
  const catId = new Map<string, number>()
  for (const [i, c] of CATEGORIES.entries()) {
    const [row] = await tx
      .insert(categories)
      .values({ slug: c.slug, name: c.name, description: c.description, image: c.image ? photo(c.image).id : null, sort: i })
      .returning()
    catId.set(c.slug, row!.id)
    for (const [j, ch] of c.children.entries()) {
      const [child] = await tx.insert(categories).values({ slug: ch.slug, name: ch.name, parentId: row!.id, sort: j }).returning()
      catId.set(ch.slug, child!.id)
    }
  }

  // Products
  const now = Date.now()
  for (const [i, p] of PRODUCTS.entries()) {
    const hasPhotos = !!p.images?.length
    const [row] = await tx
      .insert(products)
      .values({
        slug: slugify(p.name),
        name: p.name,
        shortDescription: p.short,
        description: p.description,
        ingredients: p.ingredients,
        howToUse: p.howToUse,
        skinTypes: p.skinTypes ?? [],
        scentNotes: p.scent,
        price: p.price,
        stock: p.stock ?? 20,
        // Products without photos stay hidden until the client uploads some.
        status: hasPhotos ? 'active' : 'draft',
        isFeatured: !!p.featured,
        isBestseller: !!p.bestseller,
        newUntil: p.isNew ? new Date(now + 60 * 864e5) : null,
        createdAt: new Date(now - (PRODUCTS.length - i) * 60_000),
      })
      .returning()
    const pid = row!.id
    for (const slug of p.categories) {
      const cid = catId.get(slug)
      if (!cid) throw new Error(`Unknown category ${slug}`)
      await tx.insert(productCategories).values({ productId: pid, categoryId: cid })
    }
    for (const [sort, n] of (p.images ?? []).entries()) {
      const img = photo(n)
      await tx.insert(productImages).values({ productId: pid, path: img.id, width: img.width, height: img.height, blur: img.blur, alt: p.name, sort })
    }
    for (const [gs, o] of (p.options ?? []).entries()) {
      const [g] = await tx
        .insert(productOptionGroups)
        .values({
          productId: pid,
          name: o.name,
          type: o.type ?? 'select',
          required: !!o.required,
          maxLength: o.maxLength ?? null,
          priceDelta: o.type === 'text' ? (o.priceDelta ?? 0) : 0,
          sort: gs,
        })
        .returning()
      for (const [vs, [label, delta]] of (o.values ?? []).entries())
        await tx.insert(productOptionValues).values({ groupId: g!.id, label, priceDelta: delta, sort: vs })
    }
  }

  await tx.insert(shippingZones).values(SHIPPING_ZONES.map((z) => ({ ...z, cities: [...z.cities] })))
  await tx.insert(pages).values(PAGES)

  const site: SiteSettings = {
    ...DEFAULT_SETTINGS,
    hero: { ...DEFAULT_SETTINGS.hero, image: photo(HOME_IMAGES.hero).id, imageAlt: 'Qirinj në enë me teksturë guri, në dritën e diellit' },
    seasonal: { ...DEFAULT_SETTINGS.seasonal, images: HOME_IMAGES.seasonal.map((n) => photo(n).id) },
    story: { ...DEFAULT_SETTINGS.story, image: photo(HOME_IMAGES.story).id },
    instagram: HOME_IMAGES.instagram.map((n) => ({ image: photo(n).id, link: DEFAULT_SETTINGS.social.instagram })),
  }
  await tx.insert(settings).values({ key: 'site', value: site }).onConflictDoUpdate({ target: settings.key, set: { value: site } })
})

// First admin (only if none exists). Credentials are written to a local file, never printed.
const [{ admins }] = (await db.select({ admins: sql<number>`count(*)::int` }).from(adminUsers)) as [{ admins: number }]
if (admins === 0) {
  const email = (process.env.ADMIN_EMAIL ?? 'admin@pureandsunny.com').toLowerCase()
  const password = process.env.ADMIN_PASSWORD ?? randomBytes(12).toString('base64url')
  await db.insert(adminUsers).values({ email, name: 'Administratori', passwordHash: await Bun.password.hash(password) })
  const file = path.resolve(import.meta.dir, '../.data/admin-credentials.txt')
  await Bun.write(file, `Admin panel: /admin\nEmail: ${email}\nPassword: ${password}\n\nChange this password after the first login.\n`)
  console.log(`Admin user created: ${email} (password saved to .data/admin-credentials.txt)`)
}

const counts = await db.execute<{ status: string; n: number }>(sql`select status, count(*)::int as n from products group by status`)
console.log('Seeded products:', [...counts].map((r) => `${r.status}=${r.n}`).join(', '))
await client.end()
