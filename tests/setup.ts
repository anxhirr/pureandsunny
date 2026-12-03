/**
 * Test preload: point every DB import at the dedicated test database
 * (created by `bun run db:local`) and bring its schema up to date.
 * Runs before any test file imports `src/db`.
 */
const base = process.env.DATABASE_URL ?? 'postgres://postgres@localhost:5433/pureandsunny'
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? base.replace(/\/[^/]+$/, '/pureandsunny_test')
if (!process.env.DATABASE_URL.includes('test')) throw new Error('Refusing to run tests against a non-test database')

const { drizzle } = await import('drizzle-orm/postgres-js')
const { migrate } = await import('drizzle-orm/postgres-js/migrator')
const postgres = (await import('postgres')).default
const client = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} })
await migrate(drizzle(client), { migrationsFolder: new URL('../drizzle', import.meta.url).pathname })
await client.end()
