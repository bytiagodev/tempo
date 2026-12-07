import { ButtonLink } from '@/components/ButtonLink'
import { bookingPage } from '@/lib/publicPages'

export function BookingLink() {
  return <ButtonLink to={bookingPage.path}>Marcar consulta</ButtonLink>
}
