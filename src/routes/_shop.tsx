import { Outlet, createFileRoute } from '@tanstack/react-router'
import { CartDrawer } from '#/components/shop/cart-drawer'
import { Footer } from '#/components/shop/footer'
import { AnnouncementBar, Header } from '#/components/shop/header'
import { SearchDialog } from '#/components/shop/search-dialog'
import { WhatsAppButton } from '#/components/shop/whatsapp'

export const Route = createFileRoute('/_shop')({ component: ShopLayout })

function ShopLayout() {
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-full bg-ink px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Kalo te përmbajtja
      </a>
      <AnnouncementBar />
      <Header />
      <main id="main" className="min-h-[60vh]">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <SearchDialog />
      <WhatsAppButton />
    </>
  )
}
