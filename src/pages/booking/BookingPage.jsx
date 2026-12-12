import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useLoaderData } from 'react-router'
import { Container } from '@/components/Container'
import { PageMetadata } from '@/components/PageMetadata'
import { PhoneLink } from '@/components/PhoneLink'
import { useBookingRequest } from '@/hooks/useBookingRequest'
import { buildPageTitle } from '@/lib/pageTitle'
import { bookingFormSchema } from '@/lib/validation'
import { BookingSteps } from '@/pages/booking/BookingSteps'
import { LoadingNotice } from '@/pages/booking/LoadingNotice'

const pageName = 'Marcar consulta'

function BookingFrame({ children }) {
  return (
    <Container className="pt-4 pb-12 sm:py-16">
      <div className="max-w-reading">
        <h1 className="mb-4 font-serif text-heading-1 font-semibold sm:mb-6">
          {pageName}
        </h1>
        {children}
      </div>
    </Container>
  )
}

export function BookingFallback() {
  return (
    <BookingFrame>
      <p role="status">A carregar a marcação.</p>
    </BookingFrame>
  )
}

export function BookingPage() {
  const { booking } = useLoaderData()
  const detailsForm = useForm({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: { fullName: '', phone: '', honeypot: '' },
  })
  const bookingRequest = useBookingRequest()

  return (
    <>
      <PageMetadata
        title={buildPageTitle(pageName)}
        description="Marque online uma consulta na Tempo Fisioterapia, nos Carvalhos: escolha o serviço, o dia e a hora."
      />
      <BookingFrame>
        {booking ? (
          <BookingSteps
            booking={booking}
            detailsForm={detailsForm}
            bookingRequest={bookingRequest}
          />
        ) : (
          <BookingUnavailable />
        )}
      </BookingFrame>
      <LoadingNotice />
    </>
  )
}

function BookingUnavailable() {
  return (
    <p className="text-lead">
      Não foi possível carregar a marcação agora. Para marcar, ligue para o{' '}
      <PhoneLink className="inline-block py-2 font-bold" />.
    </p>
  )
}
