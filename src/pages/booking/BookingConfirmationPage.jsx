import { useEffect, useRef } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Container } from '@/components/Container'
import { PageMetadata } from '@/components/PageMetadata'
import { buildPageTitle } from '@/lib/pageTitle'
import { bookingPage } from '@/lib/publicPages'

const pageName = 'Consulta marcada'

export function BookingConfirmationPage() {
  const { state } = useLocation()

  if (!state?.reference) return <Navigate to={bookingPage.path} replace />

  return <Confirmation reference={state.reference} />
}

function Confirmation({ reference }) {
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
        <p className="text-lead">
          Referência: <strong className="tabular-nums">{reference}</strong>
        </p>
      </div>
    </Container>
  )
}
