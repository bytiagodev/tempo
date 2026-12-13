import { useState } from 'react'
import { Link as RouterLink, useLocation } from 'react-router'
import { ButtonLink } from '@/components/ButtonLink'
import { Container } from '@/components/Container'
import { Logo } from '@/components/Logo'
import { MobileMenu } from '@/components/MobileMenu'
import { PageNavLink } from '@/components/PageNavLink'
import { bookingPage, homePage, mainPages } from '@/lib/publicPages'

export function SiteHeader() {
  const { pathname } = useLocation()
  const [opensOnLoad] = useState(pathname !== homePage.path)

  return (
    <header className="bg-surface">
      <Container className="flex flex-wrap items-center justify-between gap-2 py-3 lg:py-4">
        <RouterLink
          to={homePage.path}
          className="flex min-h-12 items-center rounded-control"
        >
          <Logo opensOnLoad={opensOnLoad} />
        </RouterLink>
        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex gap-6">
            {mainPages.map((page) => (
              <li key={page.path}>
                <PageNavLink page={page} />
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <ButtonLink to={bookingPage.path} density="compact">
            {bookingPage.label}
          </ButtonLink>
          <MobileMenu />
        </div>
      </Container>
    </header>
  )
}
