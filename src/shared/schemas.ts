import { z } from 'zod'
import { isValidPhone } from './phone'

export const COUNTRIES = [
  { code: 'AL', name: 'Shqipëri' },
  { code: 'XK', name: 'Kosovë' },
  { code: 'MK', name: 'Maqedoni e Veriut' },
] as const
export const countryCode = z.enum(['AL', 'XK', 'MK'])

export const SORTS = ['te-rejat', 'cmimi-rrites', 'cmimi-zbrites', 'me-te-shiturat'] as const

/** Shop listing filters — also the URL search params of /dyqani. */
export const productFilters = z.object({
  kategoria: z.string().optional(),
  koleksioni: z.enum(['te-rejat', 'me-te-shiturat', 'oferta']).optional(),
  q: z.string().max(80).optional(),
  min: z.coerce.number().int().min(0).optional(),
  max: z.coerce.number().int().min(0).optional(),
  stok: z.coerce.boolean().optional(),
  lekura: z.string().optional(),
  rendit: z.enum(SORTS).optional(),
  faqe: z.coerce.number().int().min(1).max(50).optional(),
})
export type ProductFilters = z.infer<typeof productFilters>

// ── Cart ───────────────────────────────────────────────────────────────────

export const cartProductLine = z.object({
  kind: z.literal('product'),
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
  /** option group id → option value id (select) or free text (text) */
  options: z.record(z.string(), z.union([z.number().int(), z.string().max(120)])).default({}),
})
export const GIFT_CARD_AMOUNTS = [2000, 5000, 10000] as const
export const cartGiftCardLine = z.object({
  kind: z.literal('giftcard'),
  amount: z.number().int().min(1000).max(100000),
  recipientName: z.string().trim().max(80).optional(),
  message: z.string().trim().max(300).optional(),
  quantity: z.number().int().min(1).max(10),
})
export const cartLine = z.discriminatedUnion('kind', [cartProductLine, cartGiftCardLine])
export type CartLine = z.infer<typeof cartLine>

export const quoteInput = z.object({
  lines: z.array(cartLine).max(50),
  country: countryCode.optional(),
  city: z.string().max(80).optional(),
  discountCode: z.string().trim().max(40).optional(),
  giftCardCode: z.string().trim().max(40).optional(),
  giftWrap: z.boolean().optional(),
})
export type QuoteInput = z.infer<typeof quoteInput>

const req = (msg: string) => z.string().trim().min(1, msg)

export const checkoutInput = quoteInput.extend({
  customerName: req('Shkruani emrin dhe mbiemrin').max(120),
  phone: req('Shkruani numrin e telefonit').refine(isValidPhone, 'Numri i telefonit nuk duket i saktë'),
  email: z.union([z.literal(''), z.email('Email-i nuk duket i saktë')]).optional(),
  country: countryCode,
  city: req('Shkruani qytetin').max(80),
  address: req('Shkruani adresën').max(300),
  notes: z.string().trim().max(500).optional(),
  giftMessage: z.string().trim().max(300).optional(),
  acceptTerms: z.literal(true, { error: 'Duhet të pranoni kushtet e shitjes' }),
})
export type CheckoutInput = z.infer<typeof checkoutInput>

export const trackInput = z.object({
  number: z.string().trim().min(3).max(30),
  phone: z.string().trim().min(6).max(30),
})

export const bookingInput = z.object({
  name: req('Shkruani emrin').max(120),
  phone: req('Shkruani numrin e telefonit').refine(isValidPhone, 'Numri i telefonit nuk duket i saktë'),
  seats: z.coerce.number().int().min(1).max(10),
  notes: z.string().trim().max(500).optional(),
})

export const reviewInput = z.object({
  name: req('Shkruani emrin').max(80),
  rating: z.coerce.number().int().min(1).max(5),
  body: z.string().trim().min(10, 'Shkruani të paktën 10 shkronja').max(1500),
  website: z.string().max(0).optional(), // honeypot
})

// ── Admin ──────────────────────────────────────────────────────────────────

export const ORDER_STATUSES = [
  'e_re',
  'konfirmuar',
  'ne_pergatitje',
  'derguar',
  'dorezuar',
  'anulluar',
  'kthyer',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  e_re: 'E re',
  konfirmuar: 'Konfirmuar',
  ne_pergatitje: 'Në përgatitje',
  derguar: 'Dërguar',
  dorezuar: 'Dorëzuar',
  anulluar: 'Anulluar',
  kthyer: 'Kthyer',
}

export const loginInput = z.object({
  email: z.email('Email i pavlefshëm'),
  password: z.string().min(1, 'Shkruani fjalëkalimin'),
})

const optText = z.string().trim().max(5000).nullish()

export const productOptionGroupInput = z.object({
  id: z.number().int().optional(),
  name: req('Emri i opsionit').max(60),
  type: z.enum(['select', 'text']),
  required: z.boolean(),
  maxLength: z.number().int().min(1).max(120).nullish(),
  priceDelta: z.number().int().min(0).default(0),
  values: z
    .array(
      z.object({
        id: z.number().int().optional(),
        label: req('Vlera').max(60),
        priceDelta: z.number().int().min(0).default(0),
      }),
    )
    .default([]),
})

export const productInput = z.object({
  name: req('Shkruani emrin e produktit').max(140),
  slug: z
    .string()
    .trim()
    .max(90)
    .regex(/^[a-z0-9-]*$/, 'Vetëm shkronja të vogla, numra dhe viza')
    .optional(),
  shortDescription: z.string().trim().max(300).nullish(),
  description: optText,
  ingredients: optText,
  howToUse: optText,
  scentNotes: z.string().trim().max(200).nullish(),
  skinTypes: z.array(z.string().trim().max(40)).max(10).default([]),
  price: z.number().int().min(0, 'Çmimi s’mund të jetë negativ'),
  compareAtPrice: z.number().int().min(0).nullish(),
  sku: z.string().trim().max(60).nullish(),
  stock: z.number().int().min(0),
  trackStock: z.boolean(),
  weightG: z.number().int().min(0).nullish(),
  status: z.enum(['draft', 'active', 'archived']),
  isFeatured: z.boolean(),
  isBestseller: z.boolean(),
  newUntil: z.string().nullish(),
  seoTitle: z.string().trim().max(120).nullish(),
  seoDescription: z.string().trim().max(300).nullish(),
  categoryIds: z.array(z.number().int()).default([]),
  images: z
    .array(z.object({ id: z.string().regex(/^[a-f0-9]{16}$/), alt: z.string().trim().max(200).nullish() }))
    .max(20)
    .default([]),
  optionGroups: z.array(productOptionGroupInput).max(8).default([]),
})
export type ProductInput = z.infer<typeof productInput>

export const categoryInput = z.object({
  name: req('Emri').max(80),
  slug: z
    .string()
    .trim()
    .max(90)
    .regex(/^[a-z0-9-]*$/)
    .optional(),
  parentId: z.number().int().nullish(),
  description: z.string().trim().max(1000).nullish(),
  image: z.string().regex(/^[a-f0-9]{16}$/).nullish(),
  isActive: z.boolean(),
  sort: z.number().int().default(0),
})

export const workshopInput = z.object({
  title: req('Titulli').max(140),
  slug: z
    .string()
    .trim()
    .max(90)
    .regex(/^[a-z0-9-]*$/)
    .optional(),
  summary: z.string().trim().max(300).nullish(),
  description: optText,
  image: z.string().regex(/^[a-f0-9]{16}$/).nullish(),
  startsAt: z.string().min(1, 'Data'),
  durationMin: z.number().int().min(15).max(1440),
  location: z.string().trim().max(200).nullish(),
  price: z.number().int().min(0),
  capacity: z.number().int().min(1).max(500),
  status: z.enum(['draft', 'published', 'cancelled']),
})

export const discountInput = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .transform((s) => s.toUpperCase()),
  type: z.enum(['percent', 'fixed']),
  value: z.number().int().min(1),
  minSubtotal: z.number().int().min(0).default(0),
  usageLimit: z.number().int().min(1).nullish(),
  startsAt: z.string().nullish(),
  endsAt: z.string().nullish(),
  isActive: z.boolean(),
})

export const shippingZoneInput = z.object({
  name: req('Emri').max(80),
  country: countryCode,
  cities: z.array(z.string().trim().min(1).max(60)).default([]),
  rate: z.number().int().min(0),
  freeOver: z.number().int().min(0).nullish(),
  etaText: z.string().trim().max(80).nullish(),
  sort: z.number().int().default(0),
  isActive: z.boolean(),
})

export const pageInput = z.object({
  title: req('Titulli').max(140),
  body: z.string().max(50000),
  isPublished: z.boolean(),
})
