import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { Logo } from '@/components/Logo'
import { OpeningHoursList } from '@/components/OpeningHoursList'
import { practice } from '@/lib/practice'
import { bookingPage, homePage, joanaPage, mainPages } from '@/lib/publicPages'

const complaintsBookUrl = 'https://www.livroreclamacoes.pt/Inicio/'

const homePhotoUrl =
  'https://www.magnific.com/free-photo/medical-assistant-preparing-physiotherapy-exercises_17613558.htm'

const joanaPhotoUrl =
  'https://www.magnific.com/free-photo/medical-assistant-helping-patient-with-physiotherapy-exercises_17613536.htm'

const footerHeadingClasses = 'mb-3 text-lead font-bold'

const footerLinkClasses = 'inline-block py-2'

export function SiteFooter() {
  return (
    <footer className="field-dark">
      <Container className="py-12 md:py-16">
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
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
          Fotografias ilustrativas, com modelos. Da Magnific:{' '}
          <Link href={homePhotoUrl} className={footerLinkClasses}>
            fotografia da página inicial
          </Link>{' '}
          e{' '}
          <Link href={joanaPhotoUrl} className={footerLinkClasses}>
            fotografia da página {joanaPage.label}
          </Link>
        </p>
      </Container>
    </footer>
  )
}

function ContactDetails() {
  return (
    <div className="sm:col-span-2 lg:col-span-1">
      <h2 className="mb-8 text-accent">
        <Logo />
      </h2>
      <address className="not-italic">
        <p>
          Telefone:{' '}
          <Link
            href={practice.phone.href}
            className="block w-fit py-2 font-display text-heading-1 whitespace-nowrap tabular-nums decoration-2 underline-offset-8"
          >
            {practice.phone.label}
          </Link>
        </p>
        <p className="mt-2">{practice.address}</p>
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
