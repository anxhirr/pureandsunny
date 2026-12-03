import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set')

const g = globalThis as unknown as { __pgClient?: ReturnType<typeof postgres> }
// Reuse the client across Vite HMR reloads in dev.
export const client = g.__pgClient ?? postgres(url, { max: 10, onnotice: () => {} })
if (process.env.NODE_ENV !== 'production') g.__pgClient = client

export const db = drizzle(client, { schema, casing: 'snake_case' })
export type DB = typeof db
export type Tx = Parameters<Parameters<DB['transaction']>[0]>[0]
export { schema }
