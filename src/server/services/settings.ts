import { eq } from 'drizzle-orm'
import type { DB, Tx } from '../../db'
import { settings } from '../../db/schema'
import { DEFAULT_SETTINGS, siteSettingsSchema, type SiteSettings } from '../../shared/settings'

const KEY = 'site'
let cache: { value: SiteSettings; at: number } | null = null

/** Site settings merged over defaults (so new keys never break old rows). Cached 30s. */
export async function getSettings(db: DB | Tx): Promise<SiteSettings> {
  if (cache && Date.now() - cache.at < 30_000) return cache.value
  const [row] = await db.select().from(settings).where(eq(settings.key, KEY))
  const stored = (row?.value ?? {}) as Partial<SiteSettings>
  const merged = Object.fromEntries(
    Object.entries(DEFAULT_SETTINGS).map(([k, v]) => {
      const s = stored[k as keyof SiteSettings]
      if (Array.isArray(v)) return [k, Array.isArray(s) ? s : v]
      return [k, typeof v === 'object' && v && s && typeof s === 'object' ? { ...v, ...s } : (s ?? v)]
    }),
  ) as SiteSettings
  const parsed = siteSettingsSchema.safeParse(merged)
  const value = parsed.success ? parsed.data : DEFAULT_SETTINGS
  cache = { value, at: Date.now() }
  return value
}

export async function saveSettings(db: DB, value: SiteSettings) {
  const v = siteSettingsSchema.parse(value)
  await db
    .insert(settings)
    .values({ key: KEY, value: v })
    .onConflictDoUpdate({ target: settings.key, set: { value: v } })
  cache = null
  return v
}
