import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { AdminPage, Empty, Pill, Thumb } from '#/components/admin/ui'
import { Button } from '#/components/ui/button'
import { adminWorkshopsQuery } from '#/lib/admin-api'
import { formatLek, formatTime, formatWeekday } from '#/lib/format'

export const Route = createFileRoute('/admin/workshops/')({ component: Workshops })

function Workshops() {
  const { data } = useQuery(adminWorkshopsQuery())
  const now = Date.now()
  return (
    <AdminPage
      title="Workshops"
      description="Krijoni data, ndiqni rezervimet dhe vendet e lira."
      actions={
        <Button size="sm" asChild>
          <Link to="/admin/workshops/$id" params={{ id: 'i-ri' }}>
            <Plus className="size-4" /> Workshop i ri
          </Link>
        </Button>
      }
    >
      {data && !data.length ? (
        <Empty>Ende asnjë workshop. Krijoni të parin dhe ai shfaqet menjëherë në faqen “Workshops”.</Empty>
      ) : (
        <div className="divide-y divide-line rounded-2xl border border-line bg-white/55">
          {data?.map((w) => {
            const past = new Date(w.startsAt).getTime() < now
            return (
              <Link key={w.id} to="/admin/workshops/$id" params={{ id: String(w.id) }} className="flex items-center gap-4 px-4 py-3 hover:bg-ink/[0.025]">
                <Thumb id={w.image} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{w.title}</p>
                  <p className="text-xs text-ink-soft">
                    {formatWeekday(w.startsAt)} · {formatTime(w.startsAt)} · {formatLek(w.price)}
                  </p>
                </div>
                {w.newBookings > 0 && <Pill tone="accent">{w.newBookings} të reja</Pill>}
                <span className="w-24 text-right text-sm tabular-nums">
                  {w.taken}/{w.capacity} vende
                </span>
                <Pill tone={w.status === 'published' ? (past ? 'neutral' : 'good') : w.status === 'draft' ? 'warn' : 'bad'}>
                  {w.status === 'published' ? (past ? 'Kaluar' : 'Publikuar') : w.status === 'draft' ? 'Draft' : 'Anuluar'}
                </Pill>
              </Link>
            )
          })}
        </div>
      )}
    </AdminPage>
  )
}
