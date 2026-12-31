import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { Link } from '@/components/Link'
import { PhoneLink } from '@/components/PhoneLink'
import { Section } from '@/components/Section'
import { bodyAreas, initialBodyAreaId } from '@/lib/bodyAreas'
import { bookingPath } from '@/lib/bookingSteps'
import { choiceClasses } from '@/lib/choiceClasses'
import { classNames } from '@/lib/classNames'
import { formatPrice } from '@/lib/money'
import { JointedFigure } from '@/pages/public/home/JointedFigure'

export function PainAreaSection({ firstVisit }) {
  const [areaId, setAreaId] = useState(initialBodyAreaId)
  const area = bodyAreas.find(({ id }) => id === areaId)

  return (
    <Section aria-labelledby="onde-doi" className="pt-12 md:pt-20">
      <h2 id="onde-doi" className="mb-8 font-display text-heading-1">
        Onde dói?
      </h2>
      <div className="grid grid-cols-[1fr_minmax(0,9.5rem)] gap-x-3 gap-y-8 md:grid-cols-[1fr_1fr] md:gap-x-12 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_minmax(0,25rem)]">
        <AreaChoices areaId={areaId} onSelect={setAreaId} />
        <JointedFigure
          areaId={areaId}
          onSelect={setAreaId}
          className="h-full max-h-80 w-full self-center md:max-h-120 lg:max-h-150"
        />
        <div className="col-span-full lg:col-span-1">
          <AreaAssessment area={area} />
          <FirstVisitBooking firstVisit={firstVisit} />
        </div>
      </div>
    </Section>
  )
}

function AreaChoices({ areaId, onSelect }) {
  return (
    <fieldset aria-labelledby="onde-doi" className="min-w-0">
      {bodyAreas.map(({ id, label }) => (
        <label
          key={id}
          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control px-3 text-lead font-medium hover:bg-background-alt has-checked:field-accent has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus lg:min-h-14"
        >
          <input
            type="radio"
            name="body-area"
            value={id}
            checked={id === areaId}
            onChange={() => onSelect(id)}
            className="peer sr-only"
          />
          <span className="size-4 shrink-0 rounded-pill border-2 border-border-strong peer-checked:border-5 peer-checked:border-ink" />
          {label}
        </label>
      ))}
    </fieldset>
  )
}

function AreaAssessment({ area }) {
  return (
    <div aria-live="polite" className="lg:min-h-60">
      <h3 className="mb-4 font-display text-heading-3">{area.label}</h3>
      <p className="mb-4">
        <strong className="block">Na primeira consulta, perguntamos</strong>{' '}
        {area.questions}
      </p>
      <p>
        <strong className="block">E observamos</strong> {area.observations}
      </p>
    </div>
  )
}

function FirstVisitBooking({ firstVisit: { service, freeTimes } }) {
  return (
    <div className="mt-6 min-h-56">
      {service && (
        <p className="mb-4 flex items-baseline justify-between gap-4 text-lead font-bold">
          {service.name}, {service.duration_minutes} min
          <span className="text-heading-3 tabular-nums">
            {formatPrice(service.price_cents)}
          </span>
        </p>
      )}
      {freeTimes.length > 0 && (
        <ul
          aria-label="Próximas vagas para avaliação"
          className="mb-3 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2"
        >
          {freeTimes.map(({ slot, dayLabel, time, path }) => (
            <li key={slot}>
              <RouterLink
                to={path}
                className={classNames(choiceClasses, 'px-4')}
              >
                {dayLabel},{' '}
                <span className="block font-bold tabular-nums">{time}</span>
              </RouterLink>
            </li>
          ))}
        </ul>
      )}
      <p>
        <Link
          to={bookingPath({ serviceId: service?.id })}
          className="inline-block py-3"
        >
          Ver horários livres
        </Link>
      </p>
      <p>
        É noutro sítio? <PhoneLink startsSentence />.
      </p>
    </div>
  )
}
