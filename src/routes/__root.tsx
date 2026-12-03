import type { QueryClient } from '@tanstack/react-query'
import { HeadContent, Outlet, Scripts, createRootRouteWithContext } from '@tanstack/react-router'
import { Toaster } from 'sonner'
import appCss from '../styles.css?url'
import { siteQuery } from '#/lib/queries'
import { jsonLd, SITE_URL } from '#/lib/seo'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery()),
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'theme-color', content: '#f7f3ee' },
      { title: 'Pure & Sunny — Handmade with love' },
      {
        name: 'description',
        content: 'Sapunë artizanalë, qirinj aromatikë, kozmetikë natyrale dhe dekor shtëpie, bërë me dorë në Shqipëri. Pagesë në dorëzim.',
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', type: 'image/png', href: '/brand/icon-192.png' },
      { rel: 'apple-touch-icon', href: '/brand/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
    ],
    scripts: [
      jsonLd({
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Pure & Sunny',
        url: SITE_URL,
        logo: `${SITE_URL}/brand/logo.png`,
        sameAs: ['https://www.instagram.com/pureandsunny/', 'https://www.instagram.com/pureandsunny.aromatherapy/', 'https://www.tiktok.com/@pureandsunny'],
      }),
    ],
  }),
  shellComponent: RootDocument,
  component: () => <Outlet />,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sq">
      <head>
        <HeadContent />
      </head>
      <body className="grain">
        {children}
        <Toaster
          position="bottom-center"
          toastOptions={{
            classNames: {
              toast: '!rounded-2xl !border-line !bg-paper !text-ink !font-sans !shadow-[0_18px_40px_-20px_rgba(43,36,36,0.35)]',
            },
          }}
        />
        <Scripts />
      </body>
    </html>
  )
}
