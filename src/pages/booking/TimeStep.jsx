import { useId } from 'react'
import { Link } from 'react-router'
import { bookingPath } from '@/lib/bookingSteps'
import { choiceClasses } from '@/lib/choiceClasses'
import { classNames } from '@/lib/classNames'
import { panelHeadingClasses } from '@/lib/headingClasses'
import { groupSlotsByDayPeriod } from '@/lib/slots'
import { formatLisbonTime } from '@/lib/time'

const dayPeriodTitles = {
  morning: 'Manhã',
  afternoon: 'Tarde',
}

export function TimeStep({ serviceId, physiotherapistId, day }) {
  return (
    <div className="flex flex-col gap-8">
      {groupSlotsByDayPeriod(day.slots).map(({ period, slots }) => (
        <DayPeriodTimes
          key={period}
          title={dayPeriodTitles[period]}
          serviceId={serviceId}
          physiotherapistId={physiotherapistId}
          lisbonDay={day.lisbonDay}
          slots={slots}
        />
      ))}
    </div>
  )
}

function DayPeriodTimes({
  title,
  serviceId,
  physiotherapistId,
  lisbonDay,
  slots,
}) {
  const headingId = useId()

  return (
    <div>
      <h3
        id={headingId}
        className={classNames('mb-3', panelHeadingClasses.public)}
      >
        {title}
      </h3>
      <ul
        aria-labelledby={headingId}
        className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] sm:gap-3"
      >
        {slots.map((slot) => {
          const time = formatLisbonTime(slot)

          return (
            <li key={slot}>
              <Link
                to={bookingPath({
                  serviceId,
                  physiotherapistId,
                  lisbonDay,
                  time,
                })}
                className={classNames(
                  choiceClasses,
                  'px-2 text-center text-lead font-bold tabular-nums',
                )}
              >
                {time}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
