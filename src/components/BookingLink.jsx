import { ButtonLink } from '@/components/ButtonLink'
import { bookingPage } from '@/lib/publicPages'

export function BookingLink({ variant }) {
  return (
    <ButtonLink to={bookingPage.path} variant={variant}>
      Marcar consulta
    </ButtonLink>
  )
}
