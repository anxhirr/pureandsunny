import { useSyncExternalStore } from 'react'

/** Tiny localStorage-backed store usable from any component (SSR-safe). */
export function createPersistentStore<T>(key: string, initial: T, validate: (v: unknown) => T | null) {
  let state = initial
  let hydrated = false
  const listeners = new Set<() => void>()

  const read = () => {
    if (hydrated || typeof window === 'undefined') return
    hydrated = true
    try {
      const raw = window.localStorage.getItem(key)
      const parsed = raw ? validate(JSON.parse(raw)) : null
      if (parsed) state = parsed
    } catch {
      /* private mode or corrupted value: start empty */
    }
    window.addEventListener('storage', (e) => {
      if (e.key !== key) return
      try {
        state = (e.newValue && validate(JSON.parse(e.newValue))) || initial
      } catch {
        state = initial
      }
      listeners.forEach((l) => l())
    })
  }

  const set = (next: T | ((prev: T) => T)) => {
    read()
    state = typeof next === 'function' ? (next as (p: T) => T)(state) : next
    try {
      window.localStorage.setItem(key, JSON.stringify(state))
    } catch {
      /* ignore quota / private mode */
    }
    listeners.forEach((l) => l())
  }

  const subscribe = (l: () => void) => {
    read()
    listeners.add(l)
    return () => listeners.delete(l)
  }

  function useStore(): T
  function useStore<S>(selector: (s: T) => S): S
  function useStore<S>(selector?: (s: T) => S) {
    return useSyncExternalStore(
      subscribe,
      () => (selector ? selector(state) : state),
      () => (selector ? selector(initial) : initial),
    )
  }

  return { useStore, set, get: () => (read(), state) }
}
