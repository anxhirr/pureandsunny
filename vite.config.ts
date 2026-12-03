import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

/**
 * Dev only: serve processed images from UPLOADS_DIR. Vite's dev server treats
 * "/uploads/x/960.webp" as a static asset and never forwards it to the app.
 * In production nginx serves this folder (and src/routes/uploads/$.ts is the fallback).
 */
function devUploads(): Plugin {
  return {
    name: 'ps-dev-uploads',
    apply: 'serve',
    configureServer(server) {
      const dir = path.resolve(process.env.UPLOADS_DIR ?? './.data/uploads')
      server.middlewares.use('/uploads', (req, res, next) => {
        const rel = (req.url ?? '').split('?')[0]!.replace(/^\//, '')
        if (!/^[a-f0-9]{16}\/\d+\.(webp|avif)$/.test(rel)) return next()
        const file = path.join(dir, rel)
        if (!fs.existsSync(file)) {
          res.statusCode = 404
          return res.end()
        }
        res.setHeader('content-type', rel.endsWith('.avif') ? 'image/avif' : 'image/webp')
        res.setHeader('cache-control', 'public, max-age=31536000, immutable')
        fs.createReadStream(file).pipe(res)
      })
    },
  }
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  server: { port: 3000 },
  ssr: { external: ['sharp', 'postgres'] },
  plugins: [
    devUploads(),
    nitro({ preset: 'bun', rollupConfig: { external: ['sharp'] } }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
})
