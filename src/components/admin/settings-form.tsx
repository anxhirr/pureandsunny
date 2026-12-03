import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { admin, settingsQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import type { SiteSettings } from '#/shared/settings'

/** Loads site settings into local state and saves the whole object back. */
export function useSettingsForm() {
  const qc = useQueryClient()
  const { data } = useQuery(settingsQuery())
  const [s, setS] = useState<SiteSettings | null>(null)
  useEffect(() => {
    if (data && !s) setS(data)
  }, [data, s])
  const save = useMutation({
    mutationFn: (v: SiteSettings) => unwrap(admin.settings.$put({ json: v })),
    onSuccess: (v) => {
      toast.success('U ruajt')
      setS(v)
      qc.setQueryData(settingsQuery().queryKey, v)
      void qc.invalidateQueries({ queryKey: ['site'] })
      void qc.invalidateQueries({ queryKey: ['home'] })
    },
    onError: (e) => toast.error(e.message),
  })
  const patch = <K extends keyof SiteSettings>(k: K, v: Partial<SiteSettings[K]>) =>
    setS((cur) => (cur ? { ...cur, [k]: Array.isArray(cur[k]) ? v : { ...(cur[k] as object), ...v } } : cur))
  return { s, setS, patch, save }
}
