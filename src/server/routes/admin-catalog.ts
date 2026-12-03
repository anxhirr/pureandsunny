import { zValidator } from '@hono/zod-validator'
import { and, asc, desc, eq, ilike, inArray, notInArray, or, sql, type SQL } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db, type Tx } from '../../db'
import {
  categories,
  mediaAssets,
  productCategories,
  productImages,
  productOptionGroups,
  productOptionValues,
  products,
} from '../../db/schema'
import { categoryInput, productInput, type ProductInput } from '../../shared/schemas'
import { slugify } from '../../lib/slug'
import { processImage } from '../services/images'
import type { AdminUser } from '../auth/session'

type Env = { Variables: { admin: AdminUser } }

async function uniqueSlug(tx: Tx | typeof db, table: typeof products | typeof categories, base: string, exceptId?: number) {
  const root = slugify(base) || 'produkt'
  for (let i = 0; ; i++) {
    const s = i ? `${root}-${i + 1}` : root
    const [hit] = await tx
      .select({ id: table.id })
      .from(table)
      .where(exceptId ? and(eq(table.slug, s), sql`${table.id} <> ${exceptId}`) : eq(table.slug, s))
    if (!hit) return s
  }
}

async function saveProduct(tx: Tx, input: ProductInput, id?: number) {
  const slug = await uniqueSlug(tx, products, input.slug || input.name, id)
  const values = {
    name: input.name,
    slug,
    shortDescription: input.shortDescription || null,
    description: input.description || null,
    ingredients: input.ingredients || null,
    howToUse: input.howToUse || null,
    scentNotes: input.scentNotes || null,
    skinTypes: input.skinTypes,
    price: input.price,
    compareAtPrice: input.compareAtPrice || null,
    sku: input.sku || null,
    stock: input.stock,
    trackStock: input.trackStock,
    weightG: input.weightG ?? null,
    status: input.status,
    isFeatured: input.isFeatured,
    isBestseller: input.isBestseller,
    newUntil: input.newUntil ? new Date(input.newUntil) : null,
    seoTitle: input.seoTitle || null,
    seoDescription: input.seoDescription || null,
  }
  const [p] = id
    ? await tx.update(products).set(values).where(eq(products.id, id)).returning()
    : await tx.insert(products).values(values).returning()
  const pid = p!.id

  await tx.delete(productCategories).where(eq(productCategories.productId, pid))
  if (input.categoryIds.length)
    await tx.insert(productCategories).values(input.categoryIds.map((categoryId) => ({ productId: pid, categoryId })))

  await tx.delete(productImages).where(eq(productImages.productId, pid))
  if (input.images.length) {
    const assets = await tx.select().from(mediaAssets).where(
      inArray(
        mediaAssets.id,
        input.images.map((i) => i.id),
      ),
    )
    const byId = new Map(assets.map((a) => [a.id, a]))
    const rows = input.images.flatMap((img, sort) => {
      const a = byId.get(img.id)
      return a ? [{ productId: pid, path: a.id, alt: img.alt || null, width: a.width, height: a.height, blur: a.blur, sort }] : []
    })
    if (rows.length) await tx.insert(productImages).values(rows)
  }

  // Option groups: upsert by id, delete the rest.
  const keepGroups = input.optionGroups.flatMap((g) => (g.id ? [g.id] : []))
  await tx
    .delete(productOptionGroups)
    .where(
      and(
        eq(productOptionGroups.productId, pid),
        keepGroups.length ? notInArray(productOptionGroups.id, keepGroups) : undefined,
      ),
    )
  for (const [sort, g] of input.optionGroups.entries()) {
    const gv = {
      productId: pid,
      name: g.name,
      type: g.type,
      required: g.required,
      maxLength: g.type === 'text' ? (g.maxLength ?? 40) : null,
      priceDelta: g.priceDelta,
      sort,
    }
    const [row] = g.id
      ? await tx.update(productOptionGroups).set(gv).where(eq(productOptionGroups.id, g.id)).returning()
      : await tx.insert(productOptionGroups).values(gv).returning()
    const gid = row!.id
    const keepVals = g.values.flatMap((v) => (v.id ? [v.id] : []))
    await tx
      .delete(productOptionValues)
      .where(and(eq(productOptionValues.groupId, gid), keepVals.length ? notInArray(productOptionValues.id, keepVals) : undefined))
    for (const [vs, v] of g.values.entries()) {
      const vv = { groupId: gid, label: v.label, priceDelta: v.priceDelta, sort: vs }
      if (v.id) await tx.update(productOptionValues).set(vv).where(eq(productOptionValues.id, v.id))
      else await tx.insert(productOptionValues).values(vv)
    }
  }
  return p!
}

async function productForEdit(id: number) {
  const p = await db.query.products.findFirst({
    where: eq(products.id, id),
    with: {
      images: { orderBy: (i, { asc }) => asc(i.sort) },
      categories: true,
      optionGroups: { orderBy: (g, { asc }) => asc(g.sort), with: { values: { orderBy: (v, { asc }) => asc(v.sort) } } },
    },
  })
  if (!p) return null
  return {
    ...p,
    categoryIds: p.categories.map((c) => c.categoryId),
    images: p.images.map((i) => ({ id: i.path, alt: i.alt, width: i.width, height: i.height, blur: i.blur })),
    newUntil: p.newUntil?.toISOString().slice(0, 10) ?? null,
  }
}

const listQuery = z.object({
  q: z.string().optional(),
  status: z.enum(['draft', 'active', 'archived', 'all']).optional(),
  kategoria: z.coerce.number().int().optional(),
  stok: z.enum(['low', 'out']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(200).default(25),
  sort: z.enum(['name', 'price', 'stock', 'updatedAt']).default('updatedAt'),
  dir: z.enum(['asc', 'desc']).default('desc'),
})

const CSV_COLUMNS = [
  'id',
  'slug',
  'name',
  'price',
  'compareAtPrice',
  'stock',
  'trackStock',
  'sku',
  'weightG',
  'status',
  'shortDescription',
  'scentNotes',
] as const

function csvEscape(v: unknown) {
  const s = v == null ? '' : String(v)
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [],
    cell = '',
    q = false
  const src = text.replace(/^﻿/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!
    if (q) {
      if (ch === '"' && src[i + 1] === '"') (cell += '"'), i++
      else if (ch === '"') q = false
      else cell += ch
    } else if (ch === '"') q = true
    else if (ch === ',') row.push(cell), (cell = '')
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell), rows.push(row), (row = []), (cell = '')
    } else cell += ch
  }
  if (cell || row.length) row.push(cell), rows.push(row)
  return rows.filter((r) => r.some((c) => c.trim()))
}

export const adminCatalogRoutes = new Hono<Env>()
  // ── Uploads ──
  .post('/uploads', async (c) => {
    const body = await c.req.parseBody({ all: true })
    const files = ([] as unknown[]).concat(body.file ?? body['file[]'] ?? []).filter((f): f is File => f instanceof File)
    if (!files.length) return c.json({ error: 'Asnjë skedar' }, 400)
    const out = []
    for (const f of files) {
      if (!/^image\/(jpeg|png|webp|avif|heic|heif)$/.test(f.type)) return c.json({ error: `${f.name}: format i pambështetur` }, 400)
      if (f.size > 25 * 1024 * 1024) return c.json({ error: `${f.name}: skedari është më i madh se 25MB` }, 400)
      const img = await processImage(Buffer.from(await f.arrayBuffer()))
      await db
        .insert(mediaAssets)
        .values({ id: img.id, originalName: f.name, width: img.width, height: img.height, blur: img.blur })
        .onConflictDoNothing()
      out.push(img)
    }
    return c.json(out)
  })
  .get('/media', async (c) => {
    const rows = await db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt)).limit(500)
    return c.json(rows)
  })

  // ── Products ──
  .get('/products', zValidator('query', listQuery), async (c) => {
    const q = c.req.valid('query')
    const where: SQL[] = [eq(products.isGiftCard, false)]
    if (q.status && q.status !== 'all') where.push(eq(products.status, q.status))
    else if (!q.status) where.push(sql`${products.status} <> 'archived'`)
    if (q.q) where.push(or(ilike(products.name, `%${q.q}%`), ilike(products.sku, `%${q.q}%`))!)
    if (q.kategoria)
      where.push(
        inArray(
          products.id,
          db.select({ id: productCategories.productId }).from(productCategories).where(eq(productCategories.categoryId, q.kategoria)),
        ),
      )
    if (q.stok === 'out') where.push(and(eq(products.trackStock, true), sql`${products.stock} <= 0`)!)
    if (q.stok === 'low') where.push(and(eq(products.trackStock, true), sql`${products.stock} between 1 and 3`)!)
    const col = { name: products.name, price: products.price, stock: products.stock, updatedAt: products.updatedAt }[q.sort]
    const [rows, [count]] = await Promise.all([
      db
        .select({
          id: products.id,
          slug: products.slug,
          name: products.name,
          price: products.price,
          compareAtPrice: products.compareAtPrice,
          stock: products.stock,
          trackStock: products.trackStock,
          status: products.status,
          sku: products.sku,
          updatedAt: products.updatedAt,
          image: sql<string | null>`(select path from ${productImages} where product_id = "products"."id" order by sort limit 1)`,
          categories: sql<string[]>`coalesce((select array_agg(c.name order by c.name) from ${productCategories} pc
            join ${categories} c on c.id = pc.category_id where pc.product_id = "products"."id"), '{}')`,
        })
        .from(products)
        .where(and(...where))
        .orderBy(q.dir === 'asc' ? asc(col) : desc(col), asc(products.id))
        .limit(q.pageSize)
        .offset((q.page - 1) * q.pageSize),
      db.select({ total: sql<number>`count(*)::int` }).from(products).where(and(...where)),
    ])
    return c.json({ rows, total: count!.total })
  })
  .get('/products/export.csv', async (c) => {
    const rows = await db.select().from(products).where(eq(products.isGiftCard, false)).orderBy(asc(products.id))
    const csv = [CSV_COLUMNS.join(','), ...rows.map((r) => CSV_COLUMNS.map((k) => csvEscape(r[k])).join(','))].join('\n')
    return c.body(`﻿${csv}`, 200, {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="produktet.csv"',
    })
  })
  .post('/products/import', async (c) => {
    const body = await c.req.parseBody()
    const file = body.file
    if (!(file instanceof File)) return c.json({ error: 'Ngarkoni një skedar CSV' }, 400)
    const [header, ...data] = parseCsv(await file.text())
    if (!header) return c.json({ error: 'Skedari është bosh' }, 400)
    const idx = (k: string) => header.findIndex((h) => h.trim() === k)
    if (idx('name') < 0) return c.json({ error: 'Mungon kolona "name"' }, 400)
    let created = 0,
      updated = 0
    const errors: string[] = []
    const num = (v: string | undefined) => (v == null || v.trim() === '' ? null : Number(v.replace(/\s/g, '')))
    await db.transaction(async (tx) => {
      for (const [n, r] of data.entries()) {
        const get = (k: string) => (idx(k) >= 0 ? r[idx(k)]?.trim() : undefined)
        const name = get('name')
        if (!name) {
          errors.push(`Rreshti ${n + 2}: mungon emri`)
          continue
        }
        const price = num(get('price'))
        if (price != null && (Number.isNaN(price) || price < 0)) {
          errors.push(`Rreshti ${n + 2}: çmim i pavlefshëm`)
          continue
        }
        const status = get('status')
        const v = {
          name,
          ...(price != null && { price }),
          ...(get('compareAtPrice') !== undefined && { compareAtPrice: num(get('compareAtPrice')) }),
          ...(get('stock') && { stock: num(get('stock')) ?? 0 }),
          ...(get('trackStock') && { trackStock: !/^(0|false|jo)$/i.test(get('trackStock')!) }),
          ...(get('sku') !== undefined && { sku: get('sku') || null }),
          ...(get('weightG') !== undefined && { weightG: num(get('weightG')) }),
          ...(status && ['draft', 'active', 'archived'].includes(status) && { status: status as 'draft' }),
          ...(get('shortDescription') !== undefined && { shortDescription: get('shortDescription') || null }),
          ...(get('scentNotes') !== undefined && { scentNotes: get('scentNotes') || null }),
        }
        const id = num(get('id'))
        const slug = get('slug')
        const [existing] = id
          ? await tx.select({ id: products.id }).from(products).where(eq(products.id, id))
          : slug
            ? await tx.select({ id: products.id }).from(products).where(eq(products.slug, slug))
            : []
        if (existing) {
          await tx.update(products).set(v).where(eq(products.id, existing.id))
          updated++
        } else {
          await tx.insert(products).values({ ...v, slug: await uniqueSlug(tx, products, slug || name) })
          created++
        }
      }
    })
    return c.json({ created, updated, errors })
  })
  .get('/products/:id', async (c) => {
    const p = await productForEdit(Number(c.req.param('id')))
    return p ? c.json(p) : c.json({ error: 'Nuk u gjet' }, 404)
  })
  .post('/products', zValidator('json', productInput), async (c) => {
    const p = await db.transaction((tx) => saveProduct(tx, c.req.valid('json')))
    return c.json({ id: p.id })
  })
  .put('/products/:id', zValidator('json', productInput), async (c) => {
    const p = await db.transaction((tx) => saveProduct(tx, c.req.valid('json'), Number(c.req.param('id'))))
    return c.json({ id: p.id })
  })
  .post('/products/:id/duplicate', async (c) => {
    const src = await productForEdit(Number(c.req.param('id')))
    if (!src) return c.json({ error: 'Nuk u gjet' }, 404)
    const input = productInput.parse({
      ...src,
      name: `${src.name} (kopje)`,
      slug: '',
      status: 'draft',
      optionGroups: src.optionGroups.map((g) => ({ ...g, id: undefined, values: g.values.map((v) => ({ ...v, id: undefined })) })),
    })
    const p = await db.transaction((tx) => saveProduct(tx, input))
    return c.json({ id: p.id })
  })
  .post(
    '/products/bulk',
    zValidator('json', z.object({ ids: z.array(z.number().int()).min(1), status: z.enum(['draft', 'active', 'archived']) })),
    async (c) => {
      const { ids, status } = c.req.valid('json')
      await db.update(products).set({ status }).where(inArray(products.id, ids))
      return c.json({ ok: true })
    },
  )
  .patch(
    '/products/:id/stock',
    zValidator('json', z.object({ stock: z.number().int().min(0) })),
    async (c) => {
      await db.update(products).set({ stock: c.req.valid('json').stock }).where(eq(products.id, Number(c.req.param('id'))))
      return c.json({ ok: true })
    },
  )

  // ── Categories ──
  .get('/categories', async (c) => {
    const rows = await db
      .select({
        id: categories.id,
        parentId: categories.parentId,
        slug: categories.slug,
        name: categories.name,
        description: categories.description,
        image: categories.image,
        sort: categories.sort,
        isActive: categories.isActive,
        count: sql<number>`(select count(*)::int from ${productCategories} where category_id = "categories"."id")`,
      })
      .from(categories)
      .orderBy(asc(categories.sort), asc(categories.name))
    return c.json(rows)
  })
  .post('/categories', zValidator('json', categoryInput), async (c) => {
    const i = c.req.valid('json')
    const [row] = await db
      .insert(categories)
      .values({ ...i, slug: await uniqueSlug(db, categories, i.slug || i.name), parentId: i.parentId ?? null })
      .returning()
    return c.json(row)
  })
  .put('/categories/:id', zValidator('json', categoryInput), async (c) => {
    const id = Number(c.req.param('id'))
    const i = c.req.valid('json')
    if (i.parentId === id) return c.json({ error: 'Kategoria s’mund të jetë prind i vetvetes' }, 400)
    const [row] = await db
      .update(categories)
      .set({ ...i, slug: await uniqueSlug(db, categories, i.slug || i.name, id), parentId: i.parentId ?? null })
      .where(eq(categories.id, id))
      .returning()
    return c.json(row)
  })
  .post(
    '/categories/reorder',
    zValidator('json', z.object({ ids: z.array(z.number().int()) })),
    async (c) => {
      await db.transaction(async (tx) => {
        for (const [sort, id] of c.req.valid('json').ids.entries())
          await tx.update(categories).set({ sort }).where(eq(categories.id, id))
      })
      return c.json({ ok: true })
    },
  )
  .delete('/categories/:id', async (c) => {
    const id = Number(c.req.param('id'))
    await db.update(categories).set({ parentId: null }).where(eq(categories.parentId, id))
    await db.delete(categories).where(eq(categories.id, id))
    return c.json({ ok: true })
  })
