import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

// All money values are integers in Albanian Lek (ALL) — no decimals.

const tsvector = customType<{ data: string }>({ dataType: () => 'tsvector' })
const ts = (name: string) => timestamp(name, { withTimezone: true })
const createdAt = () => ts('created_at').notNull().defaultNow()
const updatedAt = () =>
  ts('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

export const productStatus = pgEnum('product_status', ['draft', 'active', 'archived'])
export const optionType = pgEnum('option_type', ['select', 'text'])
export const orderStatus = pgEnum('order_status', [
  'e_re',
  'konfirmuar',
  'ne_pergatitje',
  'derguar',
  'dorezuar',
  'anulluar',
  'kthyer',
])
export const paymentMethod = pgEnum('payment_method', ['cod'])
export const paymentStatus = pgEnum('payment_status', ['pa_paguar', 'paguar', 'rimbursuar'])
export const discountType = pgEnum('discount_type', ['percent', 'fixed'])
export const giftCardStatus = pgEnum('gift_card_status', ['pending', 'active', 'depleted', 'void'])
export const workshopStatus = pgEnum('workshop_status', ['draft', 'published', 'cancelled'])
export const bookingStatus = pgEnum('booking_status', ['e_re', 'konfirmuar', 'anulluar'])
export const reviewStatus = pgEnum('review_status', ['pending', 'approved', 'rejected'])

// ── Catalog ────────────────────────────────────────────────────────────────

export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    parentId: integer('parent_id'),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    image: text('image'),
    sort: integer('sort').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('categories_slug_uq').on(t.slug), index('categories_parent_idx').on(t.parentId)],
)

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    shortDescription: text('short_description'),
    description: text('description'),
    ingredients: text('ingredients'),
    howToUse: text('how_to_use'),
    skinTypes: text('skin_types').array().notNull().default(sql`'{}'::text[]`),
    scentNotes: text('scent_notes'),
    price: integer('price').notNull().default(0),
    compareAtPrice: integer('compare_at_price'),
    sku: text('sku'),
    stock: integer('stock').notNull().default(0),
    trackStock: boolean('track_stock').notNull().default(true),
    weightG: integer('weight_g'),
    status: productStatus('status').notNull().default('draft'),
    isFeatured: boolean('is_featured').notNull().default(false),
    isBestseller: boolean('is_bestseller').notNull().default(false),
    isGiftCard: boolean('is_gift_card').notNull().default(false),
    newUntil: ts('new_until'),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      sql`to_tsvector('simple', immutable_unaccent(coalesce(name,'') || ' ' || coalesce(short_description,'') || ' ' || coalesce(scent_notes,'') || ' ' || coalesce(ingredients,'')))`,
    ),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('products_slug_uq').on(t.slug),
    index('products_status_idx').on(t.status),
    index('products_search_idx').using('gin', t.searchVector),
  ],
)

export const productCategories = pgTable(
  'product_categories',
  {
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.categoryId] })],
)

export const productImages = pgTable(
  'product_images',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    path: text('path').notNull(), // image id, e.g. "a1b2c3" → /uploads/a1b2c3/{w}.{fmt}
    alt: text('alt'),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    blur: text('blur'), // tiny base64 webp placeholder
    sort: integer('sort').notNull().default(0),
  },
  (t) => [index('product_images_product_idx').on(t.productId)],
)

export const productOptionGroups = pgTable('product_option_groups', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  type: optionType('type').notNull().default('select'),
  required: boolean('required').notNull().default(false),
  maxLength: integer('max_length'),
  priceDelta: integer('price_delta').notNull().default(0), // for text options
  sort: integer('sort').notNull().default(0),
})

export const productOptionValues = pgTable('product_option_values', {
  id: serial('id').primaryKey(),
  groupId: integer('group_id')
    .notNull()
    .references(() => productOptionGroups.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  priceDelta: integer('price_delta').notNull().default(0),
  sort: integer('sort').notNull().default(0),
})

// ── Shipping & discounts ───────────────────────────────────────────────────

export const shippingZones = pgTable('shipping_zones', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  country: text('country').notNull(), // AL | XK | MK
  cities: text('cities').array().notNull().default(sql`'{}'::text[]`), // empty = whole country
  rate: integer('rate').notNull(),
  freeOver: integer('free_over'),
  etaText: text('eta_text'),
  sort: integer('sort').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
})

export const discountCodes = pgTable(
  'discount_codes',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull(),
    type: discountType('type').notNull(),
    value: integer('value').notNull(),
    minSubtotal: integer('min_subtotal').notNull().default(0),
    usageLimit: integer('usage_limit'),
    usedCount: integer('used_count').notNull().default(0),
    startsAt: ts('starts_at'),
    endsAt: ts('ends_at'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('discount_codes_code_uq').on(t.code)],
)

// ── Orders ─────────────────────────────────────────────────────────────────

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    number: text('number').notNull(),
    status: orderStatus('status').notNull().default('e_re'),
    customerName: text('customer_name').notNull(),
    phone: text('phone').notNull(),
    email: text('email'),
    country: text('country').notNull(),
    city: text('city').notNull(),
    address: text('address').notNull(),
    notes: text('notes'),
    shippingZoneId: integer('shipping_zone_id').references(() => shippingZones.id),
    subtotal: integer('subtotal').notNull(),
    shipping: integer('shipping').notNull(),
    discount: integer('discount').notNull().default(0),
    discountCode: text('discount_code'),
    giftCardAmount: integer('gift_card_amount').notNull().default(0),
    giftCardCode: text('gift_card_code'),
    giftWrap: boolean('gift_wrap').notNull().default(false),
    giftWrapPrice: integer('gift_wrap_price').notNull().default(0),
    giftMessage: text('gift_message'),
    total: integer('total').notNull(),
    paymentMethod: paymentMethod('payment_method').notNull().default('cod'),
    paymentStatus: paymentStatus('payment_status').notNull().default('pa_paguar'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('orders_number_uq').on(t.number),
    index('orders_status_idx').on(t.status),
    index('orders_created_idx').on(t.createdAt),
  ],
)

export type OrderItemOption = { group: string; value: string; priceDelta: number }

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    image: text('image'),
    unitPrice: integer('unit_price').notNull(),
    quantity: integer('quantity').notNull(),
    options: jsonb('options').$type<OrderItemOption[]>().notNull().default([]),
    giftCardId: integer('gift_card_id'),
  },
  (t) => [index('order_items_order_idx').on(t.orderId), index('order_items_product_idx').on(t.productId)],
)

export const orderEvents = pgTable(
  'order_events',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    status: orderStatus('status'),
    note: text('note'),
    isInternal: boolean('is_internal').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index('order_events_order_idx').on(t.orderId)],
)

// ── Gift cards ─────────────────────────────────────────────────────────────

export const giftCards = pgTable(
  'gift_cards',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull(),
    amount: integer('amount').notNull(),
    balance: integer('balance').notNull(),
    status: giftCardStatus('status').notNull().default('pending'),
    orderId: integer('order_id').references(() => orders.id, { onDelete: 'set null' }),
    recipientName: text('recipient_name'),
    message: text('message'),
    createdAt: createdAt(),
    activatedAt: ts('activated_at'),
  },
  (t) => [uniqueIndex('gift_cards_code_uq').on(t.code)],
)

export const giftCardLedger = pgTable('gift_card_ledger', {
  id: serial('id').primaryKey(),
  giftCardId: integer('gift_card_id')
    .notNull()
    .references(() => giftCards.id, { onDelete: 'cascade' }),
  orderId: integer('order_id').references(() => orders.id, { onDelete: 'set null' }),
  delta: integer('delta').notNull(),
  note: text('note'),
  createdAt: createdAt(),
})

// ── Workshops ──────────────────────────────────────────────────────────────

export const workshops = pgTable(
  'workshops',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    summary: text('summary'),
    description: text('description'),
    image: text('image'),
    startsAt: ts('starts_at').notNull(),
    durationMin: integer('duration_min').notNull().default(120),
    location: text('location'),
    price: integer('price').notNull(),
    capacity: integer('capacity').notNull(),
    status: workshopStatus('status').notNull().default('draft'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('workshops_slug_uq').on(t.slug)],
)

export const workshopBookings = pgTable(
  'workshop_bookings',
  {
    id: serial('id').primaryKey(),
    workshopId: integer('workshop_id')
      .notNull()
      .references(() => workshops.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    seats: integer('seats').notNull(),
    notes: text('notes'),
    status: bookingStatus('status').notNull().default('e_re'),
    createdAt: createdAt(),
  },
  (t) => [index('workshop_bookings_ws_idx').on(t.workshopId)],
)

// ── Reviews ────────────────────────────────────────────────────────────────

export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    rating: integer('rating').notNull(),
    body: text('body').notNull(),
    status: reviewStatus('status').notNull().default('pending'),
    createdAt: createdAt(),
  },
  (t) => [index('reviews_product_idx').on(t.productId, t.status)],
)

// ── Content & settings ─────────────────────────────────────────────────────

export const pages = pgTable(
  'pages',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull().default(''),
    isPublished: boolean('is_published').notNull().default(true),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('pages_slug_uq').on(t.slug)],
)

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: updatedAt(),
})

export const mediaAssets = pgTable('media_assets', {
  id: text('id').primaryKey(), // image id
  originalName: text('original_name'),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  blur: text('blur'),
  createdAt: createdAt(),
})

// ── Admin ──────────────────────────────────────────────────────────────────

export const adminUsers = pgTable(
  'admin_users',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('admin_users_email_uq').on(t.email)],
)

export const adminSessions = pgTable('admin_sessions', {
  id: text('id').primaryKey(), // sha256 of the token
  userId: integer('user_id')
    .notNull()
    .references(() => adminUsers.id, { onDelete: 'cascade' }),
  expiresAt: ts('expires_at').notNull(),
  createdAt: createdAt(),
})

export const adminNotifications = pgTable(
  'admin_notifications',
  {
    id: serial('id').primaryKey(),
    type: text('type').notNull(), // order | booking | review | giftcard
    title: text('title').notNull(),
    body: text('body'),
    link: text('link'),
    readAt: ts('read_at'),
    createdAt: createdAt(),
  },
  (t) => [index('admin_notifications_created_idx').on(t.createdAt)],
)

// ── Relations ──────────────────────────────────────────────────────────────

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, { fields: [categories.parentId], references: [categories.id], relationName: 'tree' }),
  children: many(categories, { relationName: 'tree' }),
  products: many(productCategories),
}))

export const productsRelations = relations(products, ({ many }) => ({
  images: many(productImages),
  categories: many(productCategories),
  optionGroups: many(productOptionGroups),
  reviews: many(reviews),
}))

export const productCategoriesRelations = relations(productCategories, ({ one }) => ({
  product: one(products, { fields: [productCategories.productId], references: [products.id] }),
  category: one(categories, { fields: [productCategories.categoryId], references: [categories.id] }),
}))

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}))

export const productOptionGroupsRelations = relations(productOptionGroups, ({ one, many }) => ({
  product: one(products, { fields: [productOptionGroups.productId], references: [products.id] }),
  values: many(productOptionValues),
}))

export const productOptionValuesRelations = relations(productOptionValues, ({ one }) => ({
  group: one(productOptionGroups, { fields: [productOptionValues.groupId], references: [productOptionGroups.id] }),
}))

export const ordersRelations = relations(orders, ({ many, one }) => ({
  items: many(orderItems),
  events: many(orderEvents),
  zone: one(shippingZones, { fields: [orders.shippingZoneId], references: [shippingZones.id] }),
}))

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}))

export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}))

export const giftCardsRelations = relations(giftCards, ({ one, many }) => ({
  order: one(orders, { fields: [giftCards.orderId], references: [orders.id] }),
  ledger: many(giftCardLedger),
}))

export const giftCardLedgerRelations = relations(giftCardLedger, ({ one }) => ({
  giftCard: one(giftCards, { fields: [giftCardLedger.giftCardId], references: [giftCards.id] }),
}))

export const workshopsRelations = relations(workshops, ({ many }) => ({
  bookings: many(workshopBookings),
}))

export const workshopBookingsRelations = relations(workshopBookings, ({ one }) => ({
  workshop: one(workshops, { fields: [workshopBookings.workshopId], references: [workshops.id] }),
}))

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
}))
