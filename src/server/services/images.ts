import { createHash } from 'node:crypto'
import { mkdir, readdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

export const IMAGE_WIDTHS = [320, 640, 960, 1440, 2000] as const
export const IMAGE_FORMATS = ['avif', 'webp'] as const

export function uploadsDir() {
  return path.resolve(process.env.UPLOADS_DIR ?? './.data/uploads')
}

export type ProcessedImage = { id: string; width: number; height: number; blur: string }

/**
 * Turns an original photo into responsive AVIF + WebP variants:
 *   {UPLOADS_DIR}/{id}/{width}.{avif|webp}
 * The id is derived from the content hash, so re-processing the same file is a no-op.
 */
export async function processImage(input: Buffer | string): Promise<ProcessedImage> {
  const buf = typeof input === 'string' ? await Bun.file(input).bytes() : input
  const id = createHash('sha256').update(buf).digest('hex').slice(0, 16)
  const dir = path.join(uploadsDir(), id)

  // rotate() applies EXIF orientation before we read dimensions.
  const base = sharp(buf, { failOn: 'none' }).rotate()
  const oriented = await base.clone().toBuffer({ resolveWithObject: true })
  const { width = 0, height = 0 } = oriented.info

  const blurBuf = await sharp(oriented.data).resize(16).webp({ quality: 40 }).toBuffer()
  const blur = `data:image/webp;base64,${blurBuf.toString('base64')}`

  const done = await stat(path.join(dir, `${IMAGE_WIDTHS[0]}.webp`)).catch(() => null)
  if (!done) {
    await mkdir(dir, { recursive: true })
    const widths = IMAGE_WIDTHS.filter((w, i) => i === 0 || w <= width)
    for (const w of widths) {
      const resized = sharp(oriented.data).resize({ width: Math.min(w, width), withoutEnlargement: true })
      await Promise.all([
        resized.clone().avif({ quality: 52, effort: 4 }).toFile(path.join(dir, `${w}.avif`)),
        resized.clone().webp({ quality: 78 }).toFile(path.join(dir, `${w}.webp`)),
      ])
    }
  }
  return { id, width, height, blur }
}

/** Widths actually generated for an image of the given original width. */
export function availableWidths(originalWidth: number) {
  return IMAGE_WIDTHS.filter((w, i) => i === 0 || w <= originalWidth)
}

export async function deleteImage(id: string) {
  if (!/^[a-f0-9]{16}$/.test(id)) return
  await rm(path.join(uploadsDir(), id), { recursive: true, force: true })
}

export async function listImageDirs() {
  return readdir(uploadsDir()).catch(() => [] as string[])
}
