import { BookingLink } from '@/components/BookingLink'
import { ButtonLink } from '@/components/ButtonLink'
import { practice } from '@/lib/practice'

export function CallOrBook() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <ButtonLink href={practice.phone.href}>
        <span className="py-3 text-heading-3 tabular-nums">
          Ligar para a clínica
        </span>
      </ButtonLink>
      <BookingLink variant="secondary" />
    </div>
  )
}
