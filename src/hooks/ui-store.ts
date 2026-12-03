import { useSyncExternalStore } from 'react'

/** Minimal open/close store shared across components (drawers, dialogs). */
export function createToggle() {
  let open = false
  const listeners = new Set<() => void>()
  const setOpen = (v: boolean) => {
    open = v
    listeners.forEach((l) => l())
  }
  const api = { setOpen }
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => void listeners.delete(l)
  }
  function useToggle(): { open: boolean; setOpen: (v: boolean) => void }
  function useToggle<S>(sel: (s: { open: boolean; setOpen: (v: boolean) => void }) => S): S
  function useToggle<S>(sel?: (s: { open: boolean; setOpen: (v: boolean) => void }) => S) {
    const o = useSyncExternalStore(subscribe, () => open, () => false)
    const state = { open: o, ...api }
    return sel ? sel(state) : state
  }
  return Object.assign(useToggle, { setOpen })
}
