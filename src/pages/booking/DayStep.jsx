import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/Button'
import { PhoneLink } from '@/components/PhoneLink'
import { bookingWindowDays } from '@/lib/bookingRules'
import { bookingPath } from '@/lib/bookingSteps'
import { formatFreeTimeCount } from '@/lib/freeTimeCount'
import { formatLisbonDay } from '@/lib/time'

const initiallyShownDayCount = 8

export function DayStep({ serviceId, freeDays }) {
  const [showsAllDays, setShowsAllDays] = useState(false)
  const firstRevealedDayRef = useRef(null)

  useEffect(() => {
    if (showsAllDays) firstRevealedDayRef.current?.focus()
  }, [showsAllDays])

  if (freeDays.length === 0) return <NoFreeDays />

  const shownDays = showsAllDays
    ? freeDays
    : freeDays.slice(0, initiallyShownDayCount)

  return (
    <>
      <ul className="divide-y divide-border border-y border-border">
        {shownDays.map(({ lisbonDay, slots }, position) => (
          <li key={lisbonDay} className="py-1">
            <Link
              ref={
                position === initiallyShownDayCount ? firstRevealedDayRef : null
              }
              to={bookingPath({ serviceId, lisbonDay })}
              className="flex min-h-14 flex-col justify-center rounded-control px-3 py-1 hover:field-accent sm:flex-row sm:items-center sm:justify-between sm:gap-x-4"
            >
              <span className="font-bold underline decoration-border-strong underline-offset-4 first-letter:uppercase">
                {formatLisbonDay(lisbonDay)}
              </span>{' '}
              <span className="text-small text-ink-muted sm:text-body-ui">
                {formatFreeTimeCount(slots.length)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {shownDays.length < freeDays.length && (
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => setShowsAllDays(true)}
        >
          Ver mais dias
        </Button>
      )}
    </>
  )
}

function NoFreeDays() {
  return (
    <p className="text-lead">
      Não há horas livres para marcar online nos próximos {bookingWindowDays}{' '}
      dias. Para marcar, ligue para o{' '}
      <PhoneLink className="inline-block py-2 font-bold" />.
    </p>
  )
}
