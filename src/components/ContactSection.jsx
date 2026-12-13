import { BookingLink } from '@/components/BookingLink'
import { OpeningHoursList } from '@/components/OpeningHoursList'
import { PhoneLink } from '@/components/PhoneLink'
import { Section } from '@/components/Section'
import { panelHeadingClasses } from '@/lib/headingClasses'
import { practice } from '@/lib/practice'

export function ContactSection({ background }) {
  return (
    <Section heading="Contactos" background={background}>
      <div className="grid items-start gap-8 md:grid-cols-2 lg:gap-12">
        <div className="flex flex-col items-start gap-4">
          <p>
            Prefere falar com alguém antes de marcar? Ligue durante o horário de
            abertura.
          </p>
          <address className="not-italic">
            <p className="text-heading-3 font-bold">
              <PhoneLink className="inline-block py-2" />
            </p>
            <p>{practice.address}</p>
          </address>
          <BookingLink />
        </div>
        <div className="rounded-card field-accent p-4 sm:p-6">
          <h3 className={`mb-3 ${panelHeadingClasses.public}`}>Horário</h3>
          <OpeningHoursList />
        </div>
      </div>
    </Section>
  )
}
