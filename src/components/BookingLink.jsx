import { ButtonLink } from '@/components/ButtonLink'
import { bookingPage } from '@/lib/publicPages'

export function BookingLink({ variant, density }) {
  return (
    <ButtonLink to={bookingPage.path} variant={variant} density={density}>
      Marcar consulta
    </ButtonLink>
  )
}
