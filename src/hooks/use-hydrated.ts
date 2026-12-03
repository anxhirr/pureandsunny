import { useSyncExternalStore } from 'react'

const noop = () => () => {}
/** false during SSR and the hydration render, true afterwards — for UI that depends on localStorage. */
export const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
