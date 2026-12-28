import { BookingLink } from '@/components/BookingLink'
import { ButtonLink } from '@/components/ButtonLink'
import { OpeningHoursContent } from '@/components/OpeningHoursContent'
import { Section } from '@/components/Section'
import { formatOpeningPeriods } from '@/lib/openingHours'
import { formatAreasServed, practice } from '@/lib/practice'

export function ContactDetails() {
  return (
    <Section background="accent" aria-labelledby="como-chegar">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[5fr_7fr]">
        <h2 id="como-chegar" className="font-display text-heading-1">
          Como chegar
        </h2>
        <div className="flex max-w-reading flex-col gap-4 text-lead">
          <p>{practice.gettingThere}</p>
          <p>{`A Tempo serve ${formatAreasServed()}.`}</p>
          <address className="font-bold not-italic">{practice.address}</address>
        </div>
      </div>
      <h3 className="mt-14 mb-3 font-display text-heading-3">
        Marcar ou ligar
      </h3>
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <ButtonLink href={practice.phone.href}>
          <span className="tabular-nums">
            Ligar para o{' '}
            <span className="whitespace-nowrap">{practice.phone.label}</span>
          </span>
        </ButtonLink>
        <BookingLink variant="secondary" />
      </div>
      <OpeningHours />
    </Section>
  )
}

function OpeningHours() {
  return (
    <OpeningHoursContent failureClassName="text-lead">
      {(groups) => (
        <dl className="flex flex-wrap gap-x-10 gap-y-3 text-lead">
          {groups.map(({ days, periods }) => (
            <div key={days}>
              <dt className="inline font-bold">{days}: </dt>
              <dd className="inline tabular-nums">
                {formatOpeningPeriods(periods)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </OpeningHoursContent>
  )
}
