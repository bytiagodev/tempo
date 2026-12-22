import { useEffect, useRef } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Container } from '@/components/Container'
import { Link } from '@/components/Link'
import { PageMetadata } from '@/components/PageMetadata'
import { PhoneLink } from '@/components/PhoneLink'
import { readConfirmation } from '@/lib/bookingConfirmation'
import { classNames } from '@/lib/classNames'
import { buildPageTitle } from '@/lib/pageTitle'
import { bookingPage, homePage } from '@/lib/publicPages'
import { formatLisbonDay, formatLisbonTime, lisbonDayOf } from '@/lib/time'
import { splitClasses } from '@/pages/booking/BookingLayout'
import { SummaryList, SummaryRow } from '@/pages/booking/SummaryList'

const pageName = 'Consulta marcada'

export function BookingConfirmationPage() {
  const { state } = useLocation()
  const confirmation = readConfirmation(state)

  if (!confirmation) return <Navigate to={bookingPage.path} replace />

  return <Confirmation {...confirmation} />
}

function Confirmation({
  reference,
  serviceName,
  physiotherapistName,
  appointmentStart,
}) {
  const headingRef = useRef(null)
  const lisbonDay = lisbonDayOf(appointmentStart)

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <PageMetadata
        title={buildPageTitle(pageName)}
        description="A sua marcação na Tempo Fisioterapia está confirmada. Guarde a referência: não enviamos email nem SMS."
        path="/marcar/confirmada"
      />
      <section className="field-accent">
        <Container
          className={classNames(
            splitClasses,
            'gap-y-6 pt-6 pb-8 lg:grid-rows-[auto_1fr] lg:pt-12 lg:pb-14',
          )}
        >
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-heading-1"
          >
            {pageName}
          </h1>
          <p className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <span className="block text-ink-muted">Referência</span>
            <strong className="block font-display text-[clamp(3rem,15vw,6rem)] leading-none tracking-tight tabular-nums select-all">
              {reference}
            </strong>
          </p>
          <p className="max-w-reading text-lead lg:col-start-1 lg:row-start-2 lg:self-end">
            Guarde esta referência. Não enviamos email nem SMS. Para alterar ou
            cancelar, <PhoneLink />.
          </p>
        </Container>
      </section>
      <Container
        className={classNames(splitClasses, 'gap-y-8 pt-8 pb-16 lg:py-14')}
      >
        <SummaryList
          label="A sua consulta"
          className="lg:col-start-2 lg:row-start-1"
        >
          <SummaryRow term="Serviço" value={serviceName} large />
          {physiotherapistName && (
            <SummaryRow
              term="Fisioterapeuta"
              value={physiotherapistName}
              large
            />
          )}
          <SummaryRow term="Dia" value={formatLisbonDay(lisbonDay)} large />
          <SummaryRow
            term="Hora"
            value={formatLisbonTime(appointmentStart)}
            large
          />
        </SummaryList>
        <div className="lg:col-start-1 lg:row-start-1">
          <p className="mb-6 bg-background-alt p-4">
            Esta clínica é fictícia: a consulta não vai acontecer.
          </p>
          <Link
            to={homePage.path}
            className="inline-flex min-h-12 items-center"
          >
            Voltar ao início
          </Link>
        </div>
      </Container>
    </>
  )
}
