import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useLoaderData } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { useBookingRequest } from '@/hooks/useBookingRequest'
import { useHasChanged } from '@/hooks/useHasChanged'
import { buildPageTitle } from '@/lib/pageTitle'
import { bookingPage } from '@/lib/publicPages'
import { bookingFormSchema } from '@/lib/validation'
import { BookingLayout, pageName } from '@/pages/booking/BookingLayout'
import { BookingSteps } from '@/pages/booking/BookingSteps'
import { BookingUnavailable } from '@/pages/booking/BookingUnavailable'
import { LoadingNotice } from '@/pages/booking/LoadingNotice'

export function BookingFallback() {
  return (
    <BookingLayout>
      <p role="status" className="min-h-64 text-lead">
        A carregar a marcação.
      </p>
    </BookingLayout>
  )
}

export function BookingPage() {
  const { booking } = useLoaderData()
  const detailsForm = useForm({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: { fullName: '', phone: '', honeypot: '' },
  })
  const bookingRequest = useBookingRequest()
  const hasReplacedContent = useHasChanged(Boolean(booking))

  return (
    <>
      <PageMetadata
        title={buildPageTitle(pageName)}
        description="Marque online uma consulta na Tempo Fisioterapia, nos Carvalhos, em quatro passos: o serviço, o dia, a hora e os seus dados."
        path={bookingPage.path}
      />
      {booking ? (
        <BookingSteps
          booking={booking}
          detailsForm={detailsForm}
          bookingRequest={bookingRequest}
          focusesOnLoad={hasReplacedContent}
        />
      ) : (
        <BookingLayout>
          <BookingUnavailable takesFocus={hasReplacedContent} />
        </BookingLayout>
      )}
      <LoadingNotice />
    </>
  )
}
