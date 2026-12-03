/**
 * Generates favicon / app icons / OG image into public/ from the logo.
 *   bun scripts/brand-assets.ts
 */
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(import.meta.dir, '..')
const pub = (p: string) => path.join(root, 'public', p)
const PAPER = '#f7f3ee'
const INK = '#2b2424'
const BLUSH = '#d69bb0'

// A dandelion seed (same geometry as components/brand/seed.tsx), centred on a paper tile.
function seedSvg(size: number, radius: number) {
  const rays = Array.from({ length: 13 }, (_, i) => {
    const a = (-160 + i * (140 / 12)) * (Math.PI / 180)
    const len = 15 + (i % 3) * 2.5
    const x = 20 + Math.cos(a) * len
    const y = 22 + Math.sin(a) * len
    return `<path d="M20 22 L${x.toFixed(1)} ${y.toFixed(1)}" stroke-width="1.5"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.5" fill="${INK}" stroke="none"/>`
  }).join('')
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${radius}" fill="${PAPER}"/>
  <circle cx="44" cy="48" r="7" fill="${BLUSH}" opacity="0.55"/>
  <g transform="translate(12 -2)" fill="none" stroke="${INK}" stroke-linecap="round">
    <path d="M20 22 C20 36 21 48 20 62" stroke-width="2"/>${rays}
  </g></svg>`)
}

// Website logo: from the high-quality transparent master, trimmed, in the sizes the UI needs.
const LOGO_SRC = path.join(root, 'logo/pure-and-sunny-rigjeneruar.png')
const trimmed = await sharp(LOGO_SRC).trim({ threshold: 10 }).png().toBuffer()
for (const w of [360, 720]) await sharp(trimmed).resize({ width: w }).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(pub(`brand/logo-${w}.webp`))
await sharp(trimmed).resize({ width: 1200 }).png({ compressionLevel: 9, palette: false }).toFile(pub('brand/logo.png'))
const tm = await sharp(trimmed).metadata()
console.log(`Logo aspect ${tm.width}x${tm.height}`)

const png = (size: number, radius = 14) => sharp(seedSvg(size, radius)).png().toBuffer()

await Bun.write(pub('brand/icon-192.png'), await png(192))
await Bun.write(pub('brand/icon-512.png'), await png(512))
await Bun.write(pub('brand/apple-touch-icon.png'), await png(180, 0))

// favicon.ico containing a single 32×32 PNG (valid ICO since Vista).
const ico32 = await png(32, 10)
const header = Buffer.alloc(22)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(1, 4)
header.writeUInt8(32, 6)
header.writeUInt8(32, 7)
header.writeUInt16LE(1, 10)
header.writeUInt16LE(32, 12)
header.writeUInt32LE(ico32.length, 14)
header.writeUInt32LE(22, 18)
await Bun.write(pub('favicon.ico'), Buffer.concat([header, ico32]))

await Bun.write(
  pub('manifest.webmanifest'),
  JSON.stringify(
    {
      name: 'Pure & Sunny',
      short_name: 'Pure & Sunny',
      lang: 'sq',
      start_url: '/',
      display: 'standalone',
      background_color: PAPER,
      theme_color: PAPER,
      icons: [
        { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2,
  ),
)

// Open Graph image: hero photo on the left, logo on paper on the right.
const manifest = await Bun.file(path.join(root, '.data/uploads/manifest.json')).json()
const photos = Object.entries(manifest as Record<string, { id: string }>)
  .filter(([k]) => !k.startsWith('pure-and-sunny'))
  .sort(([a], [b]) => a.localeCompare(b))
const heroId = photos[237 - 1]![1].id
const hero = await sharp(path.join(root, `.data/uploads/${heroId}/1440.webp`)).resize(600, 630, { fit: 'cover' }).toBuffer()
const logo = await sharp(trimmed).resize(460).png().toBuffer()
const logoMeta = await sharp(logo).metadata()
await sharp({ create: { width: 1200, height: 630, channels: 3, background: PAPER } })
  .composite([
    { input: hero, left: 0, top: 0 },
    { input: logo, left: 600 + Math.round((600 - 460) / 2), top: Math.round((630 - (logoMeta.height ?? 200)) / 2) },
  ])
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile(pub('brand/og.jpg'))

console.log('Brand assets written to public/')
