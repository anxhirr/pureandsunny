import { createIsomorphicFn } from '@tanstack/react-start'
import { hc, type InferResponseType } from 'hono/client'
import type { AppType } from '#/server/app'

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data: Record<string, unknown> = {},
  ) {
    super(message)
  }
}

/** During SSR, call the Hono app in-process instead of over the network. */
const getFetch = createIsomorphicFn()
  .server((): typeof fetch => (async (input: RequestInfo | URL, init?: RequestInit) => {
    const { app } = await import('#/server/app')
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'http://localhost')
    return app.fetch(new Request(url, init))
  }) as typeof fetch)
  .client((): typeof fetch => ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, { credentials: 'same-origin', ...init })) as typeof fetch)

export const api = hc<AppType>('/', { fetch: ((input, init) => getFetch()(input, init)) as typeof fetch }).api

type Body<R> = R extends { json(): Promise<infer J> } ? J : never
/** Success body of a hono client response union (drops `{ error }` and zod-validator failure shapes). */
export type Ok<R> = Exclude<Body<R>, { error: unknown } | { success: false }>

/** Awaits a hono client call, throwing ApiError with the server's Albanian message on failure. */
export async function unwrap<R extends { ok: boolean; status: number; json(): Promise<unknown> }>(p: Promise<R>): Promise<Ok<R>> {
  const res = await p
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    const zodMsg = (data.error as { issues?: { message: string }[] } | undefined)?.issues?.[0]?.message
    throw new ApiError(typeof data.error === 'string' ? data.error : (zodMsg ?? 'Ndodhi një gabim'), res.status, data)
  }
  return (await res.json()) as Ok<R>
}

export type { InferResponseType }
