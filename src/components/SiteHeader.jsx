import { Link as RouterLink } from 'react-router'
import { ButtonLink } from '@/components/ButtonLink'
import { Container } from '@/components/Container'
import { MobileMenu } from '@/components/MobileMenu'
import { PageNavLink } from '@/components/PageNavLink'
import { practice } from '@/lib/practice'
import { bookingPage, homePage, mainPages } from '@/lib/publicPages'

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-surface">
      <Container className="flex flex-wrap items-center justify-between gap-2 py-3">
        <RouterLink
          to={homePage.path}
          className="flex min-h-12 w-min items-center rounded-control font-serif text-body leading-tight font-semibold text-primary sm:w-auto sm:text-lead"
        >
          {practice.name}
        </RouterLink>
        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex gap-1">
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
