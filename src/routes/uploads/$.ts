import path from 'node:path'
import { createFileRoute } from '@tanstack/react-router'
import { uploadsDir } from '#/server/services/images'

// In production nginx serves /uploads directly; this is the dev/fallback path.
export const Route = createFileRoute('/uploads/$')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const rel = params._splat ?? ''
        if (!/^[a-f0-9]{16}\/\d+\.(webp|avif)$/.test(rel)) return new Response('Not found', { status: 404 })
        const file = Bun.file(path.join(uploadsDir(), rel))
        if (!(await file.exists())) return new Response('Not found', { status: 404 })
        return new Response(file, {
          headers: {
            'content-type': rel.endsWith('.avif') ? 'image/avif' : 'image/webp',
            'cache-control': 'public, max-age=31536000, immutable',
          },
        })
      },
    },
  },
})
