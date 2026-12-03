import { and, asc, desc, eq, gte, inArray, isNotNull, lte, ne, or, sql, type SQL } from 'drizzle-orm'
import type { DB } from '../../db'
import {
  categories,
  orderItems,
  orders,
  productCategories,
  productImages,
  productOptionGroups,
  products,
  reviews,
} from '../../db/schema'
import type { ProductFilters } from '../../shared/schemas'

export const PAGE_SIZE = 12

export type ImageRef = { id: string; width: number; height: number; blur: string | null; alt: string | null }

export type ProductCard = {
  id: number
  slug: string
  name: string
  shortDescription: string | null
  price: number
  compareAtPrice: number | null
  inStock: boolean
  isNew: boolean
  isBestseller: boolean
  hasOptions: boolean
  images: ImageRef[]
  rating: { average: number; count: number } | null
}

const soldLast90 = sql<number>`coalesce((
  select sum(oi.quantity) from ${orderItems} oi join ${orders} o on o.id = oi.order_id
  where oi.product_id = "products"."id" and o.status not in ('anulluar','kthyer')
    and o.created_at > now() - interval '90 days'), 0)`

async function hydrateCards(db: DB, rows: (typeof products.$inferSelect)[]): Promise<ProductCard[]> {
  if (!rows.length) return []
  const ids = rows.map((r) => r.id)
  const [imgs, ratings, optionCounts] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(and(inArray(productImages.productId, ids), lte(productImages.sort, 1)))
      .orderBy(asc(productImages.sort)),
    db
      .select({
        productId: reviews.productId,
        average: sql<number>`round(avg(${reviews.rating})::numeric, 1)::float`,
        count: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(and(inArray(reviews.productId, ids), eq(reviews.status, 'approved')))
      .groupBy(reviews.productId),
    db
      .select({ productId: productOptionGroups.productId, n: sql<number>`count(*)::int` })
      .from(productOptionGroups)
      .where(and(inArray(productOptionGroups.productId, ids), eq(productOptionGroups.required, true)))
      .groupBy(productOptionGroups.productId),
  ])
  const now = new Date()
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    price: p.price,
    compareAtPrice: p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice : null,
    inStock: !p.trackStock || p.stock > 0,
    isNew: !!p.newUntil && p.newUntil > now,
    isBestseller: p.isBestseller,
    hasOptions: optionCounts.some((o) => o.productId === p.id && o.n > 0),
    images: imgs
      .filter((i) => i.productId === p.id)
      .map((i) => ({ id: i.path, width: i.width, height: i.height, blur: i.blur, alt: i.alt })),
    rating: (() => {
      const r = ratings.find((x) => x.productId === p.id)
      return r ? { average: r.average, count: r.count } : null
    })(),
  }))
}

/** Category slug + all of its descendants' ids. */
async function categoryScope(db: DB, slug: string) {
  const all = await db.select({ id: categories.id, parentId: categories.parentId, slug: categories.slug }).from(categories)
  const root = all.find((c) => c.slug === slug)
  if (!root) return []
  const ids = [root.id]
  for (let i = 0; i < ids.length; i++) for (const c of all) if (c.parentId === ids[i]) ids.push(c.id)
  return ids
}

export async function listProducts(db: DB, f: ProductFilters, pageSize = PAGE_SIZE) {
  const where: SQL[] = [eq(products.status, 'active'), eq(products.isGiftCard, false)]
  if (f.kategoria) {
    const ids = await categoryScope(db, f.kategoria)
    if (!ids.length) return { items: [], total: 0, page: 1, pageCount: 0 }
    where.push(
      inArray(
        products.id,
        db.select({ id: productCategories.productId }).from(productCategories).where(inArray(productCategories.categoryId, ids)),
      ),
    )
  }
  if (f.koleksioni === 'te-rejat') where.push(sql`${products.newUntil} > now()`)
  if (f.koleksioni === 'oferta') where.push(and(isNotNull(products.compareAtPrice), sql`${products.compareAtPrice} > ${products.price}`)!)
  if (f.koleksioni === 'me-te-shiturat') where.push(or(eq(products.isBestseller, true), sql`${soldLast90} > 0`)!)
  if (f.min != null) where.push(gte(products.price, f.min))
  if (f.max != null) where.push(lte(products.price, f.max))
  if (f.stok) where.push(or(eq(products.trackStock, false), sql`${products.stock} > 0`)!)
  if (f.lekura) where.push(sql`${f.lekura} = any(${products.skinTypes})`)
  if (f.q) where.push(searchCondition(f.q))

  const order =
    f.rendit === 'cmimi-rrites'
      ? [asc(products.price)]
      : f.rendit === 'cmimi-zbrites'
        ? [desc(products.price)]
        : f.rendit === 'me-te-shiturat'
          ? [desc(products.isBestseller), desc(soldLast90)]
          : [desc(products.isFeatured), desc(products.createdAt)]

  const page = f.faqe ?? 1
  const [rows, [{ total }]] = (await Promise.all([
    db
      .select()
      .from(products)
      .where(and(...where))
      .orderBy(...order, asc(products.id))
      .limit(pageSize * page), // "load more": return everything up to this page
    db.select({ total: sql<number>`count(*)::int` }).from(products).where(and(...where)),
  ])) as [(typeof products.$inferSelect)[], [{ total: number }]]
  return { items: await hydrateCards(db, rows), total, page, pageCount: Math.ceil(total / pageSize) }
}

function searchCondition(q: string) {
  const term = q.trim()
  return sql`(${products.searchVector} @@ websearch_to_tsquery('simple', immutable_unaccent(${term}))
    or immutable_unaccent(lower(${products.name})) % immutable_unaccent(lower(${term}))
    or immutable_unaccent(lower(${products.name})) like '%' || immutable_unaccent(lower(${term})) || '%')`
}

export async function searchProducts(db: DB, q: string, limit = 8) {
  const term = q.trim()
  if (term.length < 2) return []
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.status, 'active'), eq(products.isGiftCard, false), searchCondition(term)))
    .orderBy(desc(sql`similarity(immutable_unaccent(lower(${products.name})), immutable_unaccent(lower(${term})))`))
    .limit(limit)
  return hydrateCards(db, rows)
}

export async function getProductCards(db: DB, opts: { featured?: boolean; bestsellers?: boolean; limit: number }) {
  const where: SQL[] = [eq(products.status, 'active'), eq(products.isGiftCard, false)]
  if (opts.featured) where.push(eq(products.isFeatured, true))
  const rows = await db
    .select()
    .from(products)
    .where(and(...where))
    .orderBy(
      ...(opts.bestsellers ? [desc(products.isBestseller), desc(soldLast90)] : [desc(products.createdAt)]),
      asc(products.id),
    )
    .limit(opts.limit)
  return hydrateCards(db, rows)
}

export async function getProductsByIds(db: DB, ids: number[]) {
  if (!ids.length) return []
  const rows = await db
    .select()
    .from(products)
    .where(and(inArray(products.id, ids), eq(products.status, 'active')))
  const cards = await hydrateCards(db, rows)
  return ids.map((id) => cards.find((c) => c.id === id)).filter((c): c is ProductCard => !!c)
}

export async function getProduct(db: DB, slug: string) {
  const p = await db.query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.status, 'active')),
    with: {
      images: { orderBy: (i, { asc }) => asc(i.sort) },
      optionGroups: { orderBy: (g, { asc }) => asc(g.sort), with: { values: { orderBy: (v, { asc }) => asc(v.sort) } } },
      categories: { with: { category: true } },
    },
  })
  if (!p) return null
  const approved = await db
    .select({ id: reviews.id, name: reviews.name, rating: reviews.rating, body: reviews.body, createdAt: reviews.createdAt })
    .from(reviews)
    .where(and(eq(reviews.productId, p.id), eq(reviews.status, 'approved')))
    .orderBy(desc(reviews.createdAt))
    .limit(50)
  const cats = p.categories.map((c) => c.category).filter((c) => c.isActive)
  const catIds = cats.map((c) => c.id)
  const relatedRows = catIds.length
    ? await db
        .selectDistinct({ p: products })
        .from(products)
        .innerJoin(productCategories, eq(productCategories.productId, products.id))
        .where(
          and(
            inArray(productCategories.categoryId, catIds),
            ne(products.id, p.id),
            eq(products.status, 'active'),
          ),
        )
        .limit(8)
    : []
  const related = await hydrateCards(
    db,
    relatedRows.map((r) => r.p),
  )
  const allCats = await db.select().from(categories)
  const leaf = cats.find((c) => c.parentId != null) ?? cats[0]
  const parent = leaf?.parentId ? allCats.find((c) => c.id === leaf.parentId) : undefined
  const now = new Date()
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    ingredients: p.ingredients,
    howToUse: p.howToUse,
    scentNotes: p.scentNotes,
    skinTypes: p.skinTypes,
    price: p.price,
    compareAtPrice: p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice : null,
    stock: p.trackStock ? p.stock : null,
    inStock: !p.trackStock || p.stock > 0,
    isNew: !!p.newUntil && p.newUntil > now,
    sku: p.sku,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    images: p.images.map((i) => ({ id: i.path, width: i.width, height: i.height, blur: i.blur, alt: i.alt })),
    optionGroups: p.optionGroups.map((g) => ({
      id: g.id,
      name: g.name,
      type: g.type,
      required: g.required,
      maxLength: g.maxLength,
      priceDelta: g.priceDelta,
      values: g.values.map((v) => ({ id: v.id, label: v.label, priceDelta: v.priceDelta })),
    })),
    breadcrumbs: [parent, leaf].filter(Boolean).map((c) => ({ slug: c!.slug, name: c!.name })),
    reviews: approved,
    rating: approved.length
      ? { average: Math.round((approved.reduce((s, r) => s + r.rating, 0) / approved.length) * 10) / 10, count: approved.length }
      : null,
    related: related.slice(0, 4),
  }
}
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProduct>>>

export async function getCategoryTree(db: DB) {
  const rows = await db
    .select({
      id: categories.id,
      parentId: categories.parentId,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      image: categories.image,
      sort: categories.sort,
      count: sql<number>`(select count(*)::int from ${productCategories} pc join ${products} p on p.id = pc.product_id
        where pc.category_id = "categories"."id" and p.status = 'active')`,
    })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sort), asc(categories.name))
  // Distinct active products in each root or any of its children (a product may sit in several).
  const totals = await db.execute<{ root: number; n: number }>(sql`
    select coalesce(c.parent_id, c.id) as root, count(distinct p.id)::int as n
    from ${productCategories} pc
    join ${categories} c on c.id = pc.category_id
    join ${products} p on p.id = pc.product_id and p.status = 'active'
    group by 1`)
  const roots = rows.filter((r) => r.parentId == null)
  return roots.map((r) => {
    const children = rows.filter((c) => c.parentId === r.id)
    return { ...r, children, total: [...totals].find((t) => t.root === r.id)?.n ?? 0 }
  })
}
export type CategoryNode = Awaited<ReturnType<typeof getCategoryTree>>[number]
