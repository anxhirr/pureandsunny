import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { sameOrigin } from './auth/session'
import { adminRoutes } from './routes/admin'
import { publicRoutes } from './routes/public'

export const app = new Hono()
  .basePath('/api')
  .use(sameOrigin)
  .route('/', publicRoutes)
  .route('/admin', adminRoutes)

app.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse()
  console.error('[api]', c.req.method, c.req.path, err)
  return c.json({ error: 'Ndodhi një gabim. Provoni përsëri.' }, 500)
})
app.notFound((c) => c.json({ error: 'Nuk u gjet' }, 404))

export type AppType = typeof app
