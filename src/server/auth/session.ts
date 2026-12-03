import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt } from 'drizzle-orm'
import type { Context, MiddlewareHandler } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { db } from '../../db'
import { adminSessions, adminUsers } from '../../db/schema'

export const SESSION_COOKIE = 'ps_admin'
const SESSION_DAYS = 30

const hash = (token: string) => createHash('sha256').update(token).digest('hex')

export async function createSession(c: Context, userId: number) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5)
  await db.insert(adminSessions).values({ id: hash(token), userId, expiresAt })
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Lax',
    path: '/',
    expires: expiresAt,
  })
}

export async function destroySession(c: Context) {
  const token = getCookie(c, SESSION_COOKIE)
  if (token) await db.delete(adminSessions).where(eq(adminSessions.id, hash(token)))
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
}

export type AdminUser = { id: number; email: string; name: string }

export async function getAdmin(c: Context): Promise<AdminUser | null> {
  const token = getCookie(c, SESSION_COOKIE)
  if (!token) return null
  const [row] = await db
    .select({ id: adminUsers.id, email: adminUsers.email, name: adminUsers.name })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.userId))
    .where(and(eq(adminSessions.id, hash(token)), gt(adminSessions.expiresAt, new Date())))
  return row ?? null
}

export const requireAdmin: MiddlewareHandler<{ Variables: { admin: AdminUser } }> = async (c, next) => {
  const admin = await getAdmin(c)
  if (!admin) return c.json({ error: 'Duhet të hyni përsëri' }, 401)
  c.set('admin', admin)
  await next()
}

/** Rejects cross-site state-changing requests (cookies are SameSite=Lax, this is defence in depth). */
export const sameOrigin: MiddlewareHandler = async (c, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const origin = c.req.header('origin')
    const host = c.req.header('x-forwarded-host') ?? c.req.header('host')
    if (origin && host && new URL(origin).host !== host) return c.json({ error: 'Origin i pavlefshëm' }, 403)
  }
  await next()
}

const attempts = new Map<string, { n: number; until: number }>()
/** Simple in-memory limiter: `max` hits per `windowMs` per key. */
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now()
  const a = attempts.get(key)
  if (!a || a.until < now) {
    attempts.set(key, { n: 1, until: now + windowMs })
    return true
  }
  a.n++
  return a.n <= max
}

export function clientIp(c: Context) {
  return c.req.header('x-real-ip') ?? c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
}
