import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { Logo } from '@/components/Logo'
import { OpeningHoursList } from '@/components/OpeningHoursList'
import { practice } from '@/lib/practice'
import { bookingPage, homePage, mainPages } from '@/lib/publicPages'

const complaintsBookUrl = 'https://www.livroreclamacoes.pt/Inicio/'

const footerHeadingClasses = 'mb-3 text-lead font-bold'

const footerLinkClasses = 'inline-block py-3'

export function SiteFooter() {
  return (
    <footer className="field-dark">
      <Container className="py-12 md:py-16">
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          <ContactDetails />
          <OpeningHours />
          <FooterPages />
        </div>
        <p className="mt-12 font-bold">
          <Link href={complaintsBookUrl} className={footerLinkClasses}>
            Livro de Reclamações Eletrónico
          </Link>
        </p>
        <p className="mt-2 text-small text-ink-muted">
          Fotografias ilustrativas, com modelos.
        </p>
      </Container>
    </footer>
  )
}

function ContactDetails() {
  return (
    <div className="sm:col-span-2 lg:col-span-1">
      <h2 className="mb-4 text-accent">
        <Logo />
      </h2>
      <address className="not-italic">
        <p>
          Telefone:{' '}
          <Link
            href={practice.phone.href}
            className="inline-block py-3 font-bold whitespace-nowrap tabular-nums"
          >
            {practice.phone.label}
          </Link>
        </p>
        <p>{practice.address}</p>
      </address>
    </div>
  )
}

function OpeningHours() {
  return (
    <div>
      <h2 className={footerHeadingClasses}>Horário</h2>
      <OpeningHoursList />
    </div>
  )
}

function FooterPages() {
  return (
    <nav aria-label="Rodapé">
      <h2 className={footerHeadingClasses}>Páginas</h2>
      <ul>
        {[homePage, ...mainPages, bookingPage].map((page) => (
          <li key={page.path}>
            <Link to={page.path} className={footerLinkClasses}>
              {page.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
