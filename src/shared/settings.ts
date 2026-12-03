import { z } from 'zod'

const imageId = z.string().regex(/^[a-f0-9]{16}$/)

export const siteSettingsSchema = z.object({
  business: z.object({
    name: z.string().max(80),
    legalName: z.string().max(120),
    nipt: z.string().max(20),
    address: z.string().max(200),
    city: z.string().max(60),
    phone: z.string().max(30),
    whatsapp: z.string().max(30),
    email: z.string().max(120),
    hours: z.string().max(120),
    mapUrl: z.string().max(500),
  }),
  social: z.object({
    instagram: z.string().max(200),
    instagramAroma: z.string().max(200),
    facebook: z.string().max(200),
    tiktok: z.string().max(200),
  }),
  announcement: z.object({ enabled: z.boolean(), text: z.string().max(140), link: z.string().max(200) }),
  checkout: z.object({
    freeShippingOver: z.number().int().min(0),
    giftWrapPrice: z.number().int().min(0),
    codNote: z.string().max(200),
  }),
  hero: z.object({
    eyebrow: z.string().max(60),
    title: z.string().max(120),
    subtitle: z.string().max(300),
    ctaLabel: z.string().max(40),
    ctaLink: z.string().max(200),
    image: imageId.nullable(),
    imageAlt: z.string().max(200),
  }),
  seasonal: z.object({
    enabled: z.boolean(),
    eyebrow: z.string().max(60),
    title: z.string().max(120),
    text: z.string().max(400),
    link: z.string().max(200),
    images: z.array(imageId).max(4),
  }),
  story: z.object({ title: z.string().max(120), text: z.string().max(1200), image: imageId.nullable() }),
  instagram: z.array(z.object({ image: imageId, link: z.string().max(300) })).max(12),
})
export type SiteSettings = z.infer<typeof siteSettingsSchema>

export const DEFAULT_SETTINGS: SiteSettings = {
  business: {
    name: 'Pure & Sunny',
    legalName: 'Pure & Sunny',
    nipt: '',
    address: '',
    city: 'Tiranë',
    phone: '+355 67 556 2444',
    whatsapp: '+355675562444',
    email: '',
    hours: 'E hënë – E shtunë, 09:00 – 19:00',
    mapUrl: '',
  },
  social: {
    instagram: 'https://www.instagram.com/pureandsunny/',
    instagramAroma: 'https://www.instagram.com/pureandsunny.aromatherapy/',
    facebook: 'https://www.facebook.com/search/top?q=Pure%26Sunny',
    tiktok: 'https://www.tiktok.com/@pureandsunny',
  },
  announcement: {
    enabled: true,
    text: 'Transport falas për porosi mbi 5 000 L · Pagesë në dorëzim',
    link: '/dyqani',
  },
  checkout: {
    freeShippingOver: 5000,
    giftWrapPrice: 300,
    codNote: 'Paguani me para në dorë kur ta merrni porosinë.',
  },
  hero: {
    eyebrow: 'Handmade with love',
    title: 'Bërë me dorë, me dashuri dhe natyrë',
    subtitle:
      'Sapunë artizanalë, qirinj aromatikë dhe objekte dekorative — të krijuara në punishten tonë, me përbërës natyralë dhe shumë durim.',
    ctaLabel: 'Zbulo dyqanin',
    ctaLink: '/dyqani',
    image: null,
    imageAlt: '',
  },
  seasonal: {
    enabled: true,
    eyebrow: 'Koleksioni i festave',
    title: 'Dhurata që ndriçojnë dimrin',
    text: 'Qirinj në formë peme, dhuratash dhe yjesh, të derdhur me dorë, për tryezën tuaj të festave ose për dikë të dashur.',
    link: '/dyqani?kategoria=qirinj-sezonale',
    images: [],
  },
  story: {
    title: 'Çdo copë mban gjurmën e duarve',
    text: 'Pure & Sunny lindi nga dashuria për bimët, aromat dhe gjërat e bëra ngadalë. Sapunët tanë piqen për javë të tëra, qirinjtë derdhen një nga një, dhe çdo objekt dekorativ lëmohet me dorë. Përdorim vajra natyralë, argjila dhe vajra esencialë, pa kompromis.',
    image: null,
  },
  instagram: [],
}
