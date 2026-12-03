import { Link, Outlet, createFileRoute, redirect, useNavigate, useRouterState } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarDays,
  ExternalLink,
  FileText,
  FolderTree,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  Percent,
  Settings,
  ShoppingBag,
  Truck,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Logo } from '#/components/brand/logo'
import { useAdminLive } from '#/components/admin/live'
import { NotificationBell } from '#/components/admin/notifications'
import { Sheet, SheetContent, SheetTitle } from '#/components/ui/sheet'
import { admin, dashboardQuery, meQuery } from '#/lib/admin-api'
import { unwrap } from '#/lib/api'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/admin')({
  ssr: false,
  beforeLoad: async ({ context, location }) => {
    try {
      const me = await context.queryClient.ensureQueryData(meQuery())
      return { me }
    } catch {
      throw redirect({ to: '/admin/hyrje', search: { pas: location.href } })
    }
  },
  head: () => ({ meta: [{ title: 'Paneli · Pure & Sunny' }, { name: 'robots', content: 'noindex' }] }),
  component: AdminLayout,
})

const NAV = [
  { to: '/admin', label: 'Paneli', icon: LayoutDashboard, exact: true },
  { to: '/admin/porosite', label: 'Porositë', icon: ShoppingBag, badge: 'orders' },
  { to: '/admin/produktet', label: 'Produktet', icon: Package },
  { to: '/admin/kategorite', label: 'Kategoritë', icon: FolderTree },
  { to: '/admin/workshops', label: 'Workshops', icon: CalendarDays },
  { to: '/admin/gift-cards', label: 'Gift Cards', icon: Gift },
  { to: '/admin/zbritjet', label: 'Kodet e zbritjes', icon: Percent },
  { to: '/admin/vleresimet', label: 'Vlerësimet', icon: MessageSquareText, badge: 'reviews' },
  { to: '/admin/dergesa', label: 'Dërgesa', icon: Truck },
  { to: '/admin/permbajtja', label: 'Përmbajtja', icon: FileText },
  { to: '/admin/cilesimet', label: 'Cilësimet', icon: Settings },
] as const

function AdminLayout() {
  const { me } = Route.useRouteContext()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [mobile, setMobile] = useState(false)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  useEffect(() => setMobile(false), [pathname])
  const go = useCallback((to: string) => void navigate({ to }), [navigate])
  useAdminLive(go)

  const logout = useMutation({
    mutationFn: () => unwrap(admin.logout.$post()),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ['admin'] })
      void navigate({ to: '/admin/hyrje' })
    },
  })

  const nav = <SideNav />
  return (
    <div className="min-h-svh bg-paper-2/40 lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="no-print sticky top-0 hidden h-svh flex-col border-r border-line bg-paper lg:flex">
        <div className="px-6 pt-6 pb-4">
          <Link to="/admin">
            <Logo className="w-[130px]" />
          </Link>
        </div>
        {nav}
        <div className="border-t border-line p-3">
          <p className="truncate px-3 text-xs text-ink-mute">{me.email}</p>
          <button type="button" onClick={() => logout.mutate()} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-soft hover:bg-ink/5 hover:text-ink">
            <LogOut className="size-4" /> Dil
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-paper/90 px-3 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMobile(true)} className="grid size-10 place-items-center rounded-full hover:bg-ink/5 lg:hidden" aria-label="Menuja">
              <Menu className="size-5" />
            </button>
            <Link to="/admin" className="lg:hidden">
              <Logo className="w-[96px]" />
            </Link>
          </div>
          <div className="flex items-center gap-1">
            <a href="/" target="_blank" rel="noreferrer" className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm text-ink-soft hover:bg-ink/5 hover:text-ink sm:flex">
              Shiko dyqanin <ExternalLink className="size-3.5" />
            </a>
            <NotificationBell />
          </div>
        </header>
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" className="w-[82vw] max-w-xs gap-0 bg-paper p-0">
          <SheetTitle className="px-6 pt-6 pb-4">
            <Logo className="w-[120px]" />
          </SheetTitle>
          {nav}
          <div className="border-t border-line p-3">
            <button type="button" onClick={() => logout.mutate()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-soft hover:bg-ink/5">
              <LogOut className="size-4" /> Dil
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function SideNav() {
  const { data } = useQuery(dashboardQuery())
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const badges: Record<string, number> = {
    orders: data?.pending.filter((o) => o.status === 'e_re').length ?? 0,
    reviews: data?.pendingReviews ?? 0,
  }
  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Paneli">
      {NAV.map((n) => {
        const active = 'exact' in n ? pathname === n.to || pathname === `${n.to}/` : pathname.startsWith(n.to)
        const count = 'badge' in n ? badges[n.badge] : 0
        return (
          <Link
            key={n.to}
            to={n.to}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
              active ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/5 hover:text-ink',
            )}
          >
            <n.icon className="size-4" strokeWidth={1.7} />
            <span className="flex-1">{n.label}</span>
            {count > 0 && (
              <span className={cn('grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[0.65rem] font-bold', active ? 'bg-paper text-ink' : 'bg-blush text-ink')}>
                {count}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
