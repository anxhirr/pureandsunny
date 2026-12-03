/**
 * Processes every original client photo into responsive variants and writes
 * a manifest (filename → image id + dimensions) used by the seed script.
 *   bun scripts/process-images.ts [dir ...]
 */
import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { processImage, uploadsDir } from '../src/server/services/images'

const root = path.resolve(import.meta.dir, '..')
const dirs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : (await readdir(path.join(root, 'foto-origjinale'))).map((d) => path.join(root, 'foto-origjinale', d))

const manifestPath = path.join(uploadsDir(), 'manifest.json')
const manifest: Record<string, { id: string; width: number; height: number; blur: string }> =
  (await Bun.file(manifestPath).exists()) ? await Bun.file(manifestPath).json() : {}

const files: string[] = []
for (const d of dirs) {
  for (const f of await readdir(d)) if (/\.(jpe?g|png)$/i.test(f)) files.push(path.join(d, f))
}

let i = 0
const queue = [...files]
async function worker() {
  for (let f = queue.shift(); f; f = queue.shift()) {
    const key = path.basename(f)
    if (!manifest[key]) manifest[key] = await processImage(f)
    i++
    if (i % 10 === 0) {
      console.log(`${i}/${files.length}`)
      await Bun.write(manifestPath, JSON.stringify(manifest, null, 1))
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker))
await Bun.write(manifestPath, JSON.stringify(manifest, null, 1))
console.log(`Done: ${files.length} images → ${uploadsDir()}`)
