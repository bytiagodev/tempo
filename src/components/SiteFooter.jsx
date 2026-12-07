import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { formatOpeningPeriods, practice } from '@/lib/practice'
import { bookingPage, homePage, mainPages } from '@/lib/publicPages'

const complaintsBookUrl = 'https://www.livroreclamacoes.pt/Inicio/'

const footerHeadingClasses = 'mb-2 font-serif text-lead font-semibold'

const footerLinkClasses = 'inline-block py-2'

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <Container className="py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <ContactDetails />
          <OpeningHours />
          <FooterPages />
        </div>
        <p className="mt-8 border-t border-border pt-4 font-bold">
          <Link href={complaintsBookUrl} className={footerLinkClasses}>
            Livro de Reclamações Eletrónico
          </Link>
        </p>
      </Container>
    </footer>
  )
}

function ContactDetails() {
  return (
    <div>
      <h2 className={footerHeadingClasses}>{practice.name}</h2>
      <address className="not-italic">
        <p>{practice.address}</p>
        <p>
          Telefone:{' '}
          <Link href={practice.phone.href} className={footerLinkClasses}>
            {practice.phone.label}
          </Link>
        </p>
      </address>
    </div>
  )
}

function OpeningHours() {
  return (
    <div>
      <h2 className={footerHeadingClasses}>Horário</h2>
      <dl className="flex flex-col gap-2">
        {practice.openingHours.map(({ days, periods }) => (
          <div key={days}>
            <dt className="font-bold">{days}</dt>
            <dd className="tabular-nums">{formatOpeningPeriods(periods)}</dd>
          </div>
        ))}
      </dl>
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
