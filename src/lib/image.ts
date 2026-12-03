// Mirrors IMAGE_WIDTHS in server/services/images.ts (kept separate so the client bundle stays light).
const WIDTHS = [320, 640, 960, 1440, 2000]

export function imageWidths(originalWidth: number) {
  return WIDTHS.filter((w, i) => i === 0 || w <= originalWidth)
}

export function imageUrl(id: string, width = 960, format: 'webp' | 'avif' = 'webp') {
  return `/uploads/${id}/${width}.${format}`
}

export function srcSet(id: string, originalWidth: number, format: 'webp' | 'avif') {
  return imageWidths(originalWidth)
    .map((w) => `/uploads/${id}/${w}.${format} ${Math.min(w, originalWidth)}w`)
    .join(', ')
}

/** Closest generated width ≥ target (or the largest available). */
export function pickWidth(originalWidth: number, target: number) {
  const ws = imageWidths(originalWidth)
  return ws.find((w) => w >= target) ?? ws[ws.length - 1]!
}
