/// <reference types="vite/client" />
import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import * as React from 'react'
import { DefaultCatchBoundary } from '~/components/DefaultCatchBoundary'
import { NotFound } from '~/components/NotFound'
import appCss from '~/styles/app.css?url'
import { formatDate, water } from '~/water/water'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'น้ำใสบ่ | โลหะหนักในน้ำที่อุบลฯ' },
      {
        name: 'description',
        content: 'รวมผลตรวจโลหะหนักในแม่น้ำและลำน้ำสำหรับคนอุบลฯ',
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico' },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <HeadContent />
      </head>
      <body>
        <div>
          <nav className="wrap flex items-center gap-x-6 py-3">
            <Link to="/" className="mr-auto py-2 font-display text-2xl font-medium">
              น้ำใสบ่
            </Link>
            <Link
              to="/news"
              className="py-2"
              activeOptions={{ includeSearch: false }}
              activeProps={{ className: 'font-semibold underline decoration-pun decoration-4 underline-offset-8' }}
            >
              ข่าว
            </Link>
            <Link
              to="/about"
              className="py-2"
              activeProps={{ className: 'font-semibold underline decoration-pun decoration-4 underline-offset-8' }}
            >
              เกี่ยวกับ
            </Link>
          </nav>
        </div>
        <main>{children}</main>
        <footer className="wrap mt-8 border-t-2 border-ink py-6 text-sm text-muted">
          ผลตรวจใช้ได้เฉพาะจุดและวันที่เก็บตัวอย่าง ข้อมูล ณ {formatDate(water.checkedOn)}{' '}
          ไม่ใช่เว็บของหน่วยงานรัฐ และไม่ใช่คำแนะนำทางการแพทย์
          <p className="mt-2">
            ดูแลโดย 9OAT0 ·{' '}
            <Link to="/about" hash="report" className="link py-1">
              แจ้งข้อมูลผิด
            </Link>
          </p>
        </footer>
        <TanStackRouterDevtools position="bottom-right" />
        <Scripts />
      </body>
    </html>
  )
}
