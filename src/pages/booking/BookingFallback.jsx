import { BookingLayout } from '@/pages/booking/BookingLayout'

export function BookingFallback() {
  return (
    <BookingLayout>
      <p role="status" className="min-h-64 text-lead">
        A carregar a marcação.
      </p>
    </BookingLayout>
  )
}
