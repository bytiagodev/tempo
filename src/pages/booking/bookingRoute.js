import { fetchAvailability } from '@/lib/availabilityData'
import { bookAppointment } from '@/lib/bookingRequest'
import { shouldReloadBooking } from '@/lib/bookingRevalidation'
import { fetchBookableServices } from '@/lib/servicesData'
import { BookingPage } from '@/pages/booking/BookingPage'

export async function loader() {
  const now = new Date()

  try {
    const [services, availability] = await Promise.all([
      fetchBookableServices(),
      fetchAvailability(now),
    ])

    return { booking: { now, services, ...availability } }
  } catch {
    return { booking: null }
  }
}

export async function action({ request }) {
  return bookAppointment(await request.json())
}

export const Component = BookingPage
export const shouldRevalidate = shouldReloadBooking
