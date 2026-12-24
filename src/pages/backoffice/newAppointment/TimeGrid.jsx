import { useId } from 'react'
import { groupSlotsByDayPeriod, groupSlotsByHour } from '@/lib/slots'
import { formatLisbonTime } from '@/lib/time'
import { RadioChoice } from '@/pages/backoffice/newAppointment/RadioChoice'

const periodTitles = { morning: 'Manhã', afternoon: 'Tarde' }

function quarterColumn(slot) {
  return 1 + new Date(slot).getUTCMinutes() / 15
}

function PeriodTimes({ title, slots, chosenSlot, onChoose }) {
  const titleId = useId()

  return (
    <div role="group" aria-labelledby={titleId}>
      <h3 id={titleId} className="mb-2 text-small font-bold">
        {title}
      </h3>
      <div className="grid grid-cols-4 gap-1.5">
        {groupSlotsByHour(slots).flatMap(({ slots: hourSlots }, hourPosition) =>
          hourSlots.map((slot) => (
            <RadioChoice
              key={slot}
              name="hora"
              value={slot}
              checked={slot === chosenSlot}
              onChange={() => onChoose(slot)}
              style={{
                gridColumn: quarterColumn(slot),
                gridRow: hourPosition + 1,
              }}
              className="justify-center tabular-nums"
            >
              {formatLisbonTime(slot)}
            </RadioChoice>
          )),
        )}
      </div>
    </div>
  )
}

export function TimeGrid({ slots, chosenSlot, onChoose }) {
  return (
    <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      {groupSlotsByDayPeriod(slots).map((group) => (
        <PeriodTimes
          key={group.period}
          title={periodTitles[group.period]}
          slots={group.slots}
          chosenSlot={chosenSlot}
          onChoose={onChoose}
        />
      ))}
    </div>
  )
}
