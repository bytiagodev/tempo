import { OpeningHoursList } from '@/components/OpeningHoursList'
import { Section } from '@/components/Section'
import { BookOrViewContacts } from '@/pages/public/chronic-pain/BookOrViewContacts'

export function ContactSection() {
  return (
    <Section background="accent" aria-labelledby="horario-da-clinica">
      <div className="grid items-start gap-x-16 gap-y-8 md:grid-cols-[7fr_5fr]">
        <div className="text-lead">
          <h2
            id="horario-da-clinica"
            className="mb-4 font-display text-heading-2"
          >
            Horário da clínica
          </h2>
          <OpeningHoursList />
        </div>
        <BookOrViewContacts />
      </div>
    </Section>
  )
}
