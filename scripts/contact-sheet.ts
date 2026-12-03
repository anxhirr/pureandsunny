// Dev helper: renders numbered contact sheets of all processed photos (row-major, 7 per row).
import sharp, { type OverlayOptions } from 'sharp'
import path from 'node:path'
const [uploads, out] = process.argv.slice(2)
const manifest: Record<string, { id: string }> = await Bun.file(path.join(uploads, 'manifest.json')).json()
const entries = Object.entries(manifest).filter(([k]) => !k.startsWith('pure-and-sunny')).sort(([a], [b]) => a.localeCompare(b))
const T = 200, L = 6, COLS = 7, ROWS = 6, PER = COLS * ROWS
for (let p = 0; p * PER < entries.length; p++) {
  const comps: OverlayOptions[] = []
  const slice = entries.slice(p * PER, (p + 1) * PER)
  for (const [i, [, { id }]] of slice.entries()) {
    const x = (i % COLS) * T, y = Math.floor(i / COLS) * (T + L)
    comps.push({ input: await sharp(path.join(uploads, id, '320.webp')).resize(T, T, { fit: 'contain', background: '#fff' }).toBuffer(), left: x, top: y })
  }
  await sharp({ create: { width: COLS * T, height: ROWS * (T + L), channels: 3, background: '#fff' } }).composite(comps).jpeg({ quality: 72 }).toFile(path.join(out, `sheet-${String(p + 1).padStart(2, '0')}.jpg`))
}
console.log(entries.length, Math.ceil(entries.length / PER))
