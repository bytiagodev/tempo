import { BookingLink } from '@/components/BookingLink'
import { Link } from '@/components/Link'
import { OpeningHoursList } from '@/components/OpeningHoursList'
import { Section } from '@/components/Section'
import { formatAreasServed, practice } from '@/lib/practice'

export function ContactDetails() {
  return (
    <Section className="field-dark" aria-labelledby="contactos">
      <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[7fr_5fr]">
        <div>
          <h2 id="contactos" className="mb-4 font-display text-heading-1">
            Contactos
          </h2>
          <Link
            href={practice.phone.href}
            className="mb-4 block w-fit py-2 font-display text-heading-1 whitespace-nowrap tabular-nums decoration-2 underline-offset-8"
          >
            {practice.phone.label}
          </Link>
          <div className="mb-8">
            <BookingLink />
          </div>
          <h3 className="mb-3 font-display text-heading-3">Horário</h3>
          <div className="text-lead">
            <OpeningHoursList />
          </div>
        </div>
        <HowToGetThere />
      </div>
    </Section>
  )
}

function HowToGetThere() {
  return (
    <div className="flex max-w-reading flex-col gap-4 text-lead lg:pt-3">
      <h3 className="font-display text-heading-3">Como chegar</h3>
      <p>{practice.gettingThere}</p>
      <p>{`A Tempo serve ${formatAreasServed()}.`}</p>
      <address className="font-bold not-italic">{practice.address}</address>
    </div>
  )
}
