import { BookingLink } from '@/components/BookingLink'
import { PhoneLink } from '@/components/PhoneLink'
import { Section } from '@/components/Section'

export function BookingClose() {
  return (
    <Section background="accent" aria-labelledby="marcar-avaliacao">
      <div className="grid items-center gap-x-16 gap-y-8 lg:grid-cols-[7fr_5fr]">
        <h2
          id="marcar-avaliacao"
          className="max-w-[14ch] font-display text-heading-1"
        >
          Marque a avaliação inicial
        </h2>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <BookingLink />
          <p className="text-lead">
            Ou ligue para o{' '}
            <PhoneLink className="inline-block py-3 font-bold" />
          </p>
        </div>
      </div>
    </Section>
  )
}
