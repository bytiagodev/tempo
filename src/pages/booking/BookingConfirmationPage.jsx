import { useEffect, useRef } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { PageMetadata } from '@/components/PageMetadata'
import { PhoneLink } from '@/components/PhoneLink'
import { readConfirmation } from '@/lib/bookingConfirmation'
import { buildPageTitle } from '@/lib/pageTitle'
import { bookingPage, homePage } from '@/lib/publicPages'
import { formatLisbonDay, formatLisbonTime, lisbonDayOf } from '@/lib/time'
import { SummaryList, SummaryRow } from '@/pages/booking/SummaryList'

const pageName = 'Consulta marcada'

export function BookingConfirmationPage() {
  const { state } = useLocation()
  const confirmation = readConfirmation(state)

  if (!confirmation) return <Navigate to={bookingPage.path} replace />

  return <Confirmation {...confirmation} />
}

function Confirmation({ reference, serviceName, appointmentStart }) {
  const headingRef = useRef(null)

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <Container className="pt-4 pb-12 sm:py-16">
      <PageMetadata
        title={buildPageTitle(pageName)}
        description="A sua consulta na Tempo Fisioterapia, nos Carvalhos, está marcada."
      />
      <div className="max-w-reading">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mb-4 font-serif text-heading-1 font-semibold sm:mb-6"
        >
          {pageName}
        </h1>
        <SummaryList label="A sua consulta">
          <SummaryRow term="Serviço" value={serviceName} />
          <SummaryRow
            term="Dia"
            value={formatLisbonDay(lisbonDayOf(appointmentStart))}
          />
          <SummaryRow term="Hora" value={formatLisbonTime(appointmentStart)} />
        </SummaryList>
        <p className="mb-6 rounded-card border border-border-strong bg-surface p-4 text-center">
          <span className="block text-ink-muted">Referência</span>
          <strong className="block text-heading-1 tracking-wider tabular-nums select-all">
            {reference}
          </strong>
        </p>
        <p className="mb-6">
          Guarde esta referência. Não enviamos email nem SMS. Para alterar ou
          cancelar, ligue para o <PhoneLink className="inline-block py-2" />.
        </p>
        <p className="mb-6 rounded-card bg-accent p-4">
          Esta clínica é fictícia: a consulta não vai acontecer.
        </p>
        <Link to={homePage.path} className="inline-flex min-h-12 items-center">
          Voltar ao início
        </Link>
      </div>
    </Container>
  )
}
