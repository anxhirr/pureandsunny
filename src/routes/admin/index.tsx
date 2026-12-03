import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, ArrowRight, CalendarDays, MessageSquareText } from 'lucide-react'
import { RevenueChart } from '#/components/admin/revenue-chart'
import { AdminPage, Card, Empty, OrderStatusBadge } from '#/components/admin/ui'
import { dashboardQuery } from '#/lib/admin-api'
import { formatDateTime, formatLek, formatWeekday } from '#/lib/format'

export const Route = createFileRoute('/admin/')({ component: Dashboard })

function Dashboard() {
  const { me } = Route.useRouteContext()
  const { data } = useQuery(dashboardQuery())
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Mirëmëngjes' : hour < 18 ? 'Mirëdita' : 'Mirëmbrëma'
  return (
    <AdminPage title={`${hello}, ${me.name.split(' ')[0]}`} description="Një vështrim i shpejtë mbi dyqanin.">
      {!data ? (
        <div className="h-96" />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Porosi sot" value={String(data.today?.n ?? 0)} sub={formatLek(data.today?.revenue ?? 0)} />
            <Stat label="7 ditët e fundit" value={formatLek(data.week?.revenue ?? 0)} sub={`${data.week?.n ?? 0} porosi`} />
            <Stat label="30 ditët e fundit" value={formatLek(data.month?.revenue ?? 0)} sub={`${data.month?.n ?? 0} porosi`} />
            <Stat label="Në pritje" value={String(data.pending.length)} sub="për t'u përpunuar" accent={data.pending.length > 0} />
          </div>

          <Card title="Të ardhurat ditore · 30 ditë">
            <RevenueChart data={data.daily} />
          </Card>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <Card
              title="Porositë për t'u përpunuar"
              actions={
                <Link to="/admin/porosite" className="flex items-center gap-1 text-xs font-semibold text-blush-deep">
                  Të gjitha <ArrowRight className="size-3" />
                </Link>
              }
            >
              {data.pending.length ? (
                <ul className="-mx-2 divide-y divide-line">
                  {data.pending.map((o) => (
                    <li key={o.id}>
                      <Link to="/admin/porosite/$id" params={{ id: String(o.id) }} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-ink/[0.03]">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold">
                            {o.number} <span className="font-normal text-ink-soft">· {o.customerName}</span>
                          </p>
                          <p className="text-xs text-ink-mute">
                            {o.city} · {formatDateTime(o.createdAt)}
                          </p>
                        </div>
                        <OrderStatusBadge status={o.status} />
                        <span className="w-20 text-right text-sm font-semibold tabular-nums">{formatLek(o.total)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>Asnjë porosi në pritje. 🎉</Empty>
              )}
            </Card>
            <div className="space-y-5">
              {data.pendingReviews > 0 && (
                <Link to="/admin/vleresimet" className="flex items-center gap-3 rounded-2xl border border-blush bg-blush-soft/60 p-4 text-sm">
                  <MessageSquareText className="size-5 text-blush-deep" />
                  <span className="flex-1">
                    <strong>{data.pendingReviews}</strong> vlerësime presin aprovim
                  </span>
                  <ArrowRight className="size-4" />
                </Link>
              )}
              <Card title={<span className="flex items-center gap-2"><AlertTriangle className="size-4 text-amber-600" /> Stok i ulët</span>}>
                {data.lowStock.length ? (
                  <ul className="space-y-2 text-sm">
                    {data.lowStock.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3">
                        <Link to="/admin/produktet/$id" params={{ id: String(p.id) }} className="truncate hover:underline">
                          {p.name}
                        </Link>
                        <span className={p.stock <= 0 ? 'font-semibold text-red-700' : 'font-semibold text-amber-700'}>{p.stock <= 0 ? 'Mbaroi' : `${p.stock} copë`}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-soft">Stoku është në rregull.</p>
                )}
              </Card>
              <Card title={<span className="flex items-center gap-2"><CalendarDays className="size-4 text-blush-deep" /> Workshop-et e ardhshme</span>}>
                {data.upcoming.length ? (
                  <ul className="space-y-3 text-sm">
                    {data.upcoming.map((w) => (
                      <li key={w.id}>
                        <Link to="/admin/workshops/$id" params={{ id: String(w.id) }} className="block hover:underline">
                          <p className="font-semibold">{w.title}</p>
                          <p className="text-xs text-ink-soft">
                            {formatWeekday(w.startsAt)} · {w.taken}/{w.capacity} vende
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-soft">Asnjë workshop i planifikuar.</p>
                )}
              </Card>
            </div>
          </div>
        </div>
      )}
    </AdminPage>
  )
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className={accent ? 'rounded-2xl bg-ink p-4 text-paper md:p-5' : 'rounded-2xl border border-line bg-white/55 p-4 md:p-5'}>
      <p className={accent ? 'text-xs text-paper/70' : 'text-xs text-ink-soft'}>{label}</p>
      <p className="mt-1.5 font-display text-[1.9rem] leading-none tabular-nums md:text-[2.3rem]">{value}</p>
      <p className={accent ? 'mt-1 text-xs text-paper/70' : 'mt-1 text-xs text-ink-mute'}>{sub}</p>
    </div>
  )
}
