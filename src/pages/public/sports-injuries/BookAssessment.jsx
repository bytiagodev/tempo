import { BookingLink } from '@/components/BookingLink'
import { PhoneLink } from '@/components/PhoneLink'
import { Section } from '@/components/Section'

export function BookAssessment() {
  return (
    <Section background="accent" aria-labelledby="marcar-avaliacao">
      <div className="grid items-end gap-x-16 gap-y-8 md:grid-cols-[7fr_5fr]">
        <h2 id="marcar-avaliacao" className="font-display text-heading-1">
          Comece pela avaliação
        </h2>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <BookingLink />
          <p>
            Ou ligue para o{' '}
            <PhoneLink className="inline-block py-2.5 font-bold" />
          </p>
        </div>
      </div>
    </Section>
  )
}
