import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Bell, BellRing, CalendarDays, MessageSquareText, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '#/components/ui/popover'
import { admin, notificationsQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { formatDateTime } from '#/lib/format'
import { cn } from '#/lib/utils'

const ICON: Record<string, typeof Bell> = { order: ShoppingBag, booking: CalendarDays, review: MessageSquareText }

export function NotificationBell() {
  const { data } = useQuery(notificationsQuery())
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [perm, setPerm] = useState(() => (typeof Notification !== 'undefined' ? Notification.permission : 'denied'))
  const readAll = useMutation({
    mutationFn: () => unwrap(admin.notifications['read-all'].$post()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'notifications'] }),
  })
  const readOne = useMutation({
    mutationFn: (id: number) => unwrap(admin.notifications[':id'].read.$post({ param: { id: String(id) } })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'notifications'] }),
  })
  const unread = data?.unread ?? 0
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="relative grid size-10 place-items-center rounded-full hover:bg-ink/5" aria-label={`Njoftimet (${unread} të palexuara)`}>
          {unread > 0 ? <BellRing className="size-5" strokeWidth={1.6} /> : <Bell className="size-5" strokeWidth={1.6} />}
          {unread > 0 && (
            <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-blush-deep px-1 text-[0.6rem] font-bold text-paper">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(92vw,380px)] rounded-2xl border-line bg-paper p-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="font-semibold">Njoftimet</p>
          {unread > 0 && (
            <button type="button" onClick={() => readAll.mutate()} className="text-xs font-semibold text-blush-deep hover:underline">
              Shëno të gjitha si të lexuara
            </button>
          )}
        </div>
        {perm === 'default' && (
          <button
            type="button"
            onClick={() => void Notification.requestPermission().then(setPerm)}
            className="block w-full border-b border-line bg-blush-soft/60 px-4 py-2.5 text-left text-xs"
          >
            🔔 Aktivizo njoftimet e browser-it për porositë e reja
          </button>
        )}
        <ul className="max-h-[60vh] overflow-y-auto">
          {data?.rows.length ? (
            data.rows.map((n) => {
              const Icon = ICON[n.type] ?? Bell
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!n.readAt) readOne.mutate(n.id)
                      setOpen(false)
                      if (n.link) void navigate({ to: n.link })
                    }}
                    className={cn('flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-ink/[0.03]', !n.readAt && 'bg-blush-soft/30')}
                  >
                    <Icon className="mt-0.5 size-4 shrink-0 text-blush-deep" />
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-sm', !n.readAt && 'font-semibold')}>{n.title}</span>
                      {n.body && <span className="block truncate text-xs text-ink-soft">{n.body}</span>}
                      <span className="block text-[0.7rem] text-ink-mute">{formatDateTime(n.createdAt)}</span>
                    </span>
                    {!n.readAt && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-blush-deep" />}
                  </button>
                </li>
              )
            })
          ) : (
            <li className="px-4 py-10 text-center text-sm text-ink-soft">Asnjë njoftim ende.</li>
          )}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
