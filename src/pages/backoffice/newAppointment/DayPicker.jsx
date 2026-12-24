import { useState } from 'react'
import { Button } from '@/components/Button'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { formatLisbonDayWithYear, addDaysToLisbonDay } from '@/lib/time'

const firstCompleteYear = '1000'

export function DayPicker({ lisbonDay, firstDay, lastDay, onChoose }) {
  const [shownDay, setShownDay] = useState(lisbonDay)
  const [typedDay, setTypedDay] = useState(lisbonDay)
  const isBookable = (day) => day >= firstDay && day <= lastDay
  const isOutside =
    typedDay.slice(0, 4) >= firstCompleteYear && !isBookable(typedDay)

  if (shownDay !== lisbonDay) {
    setShownDay(lisbonDay)
    setTypedDay(lisbonDay)
  }

  function typeDay(event) {
    const day = event.target.value
    setTypedDay(day)
    if (isBookable(day) && day !== lisbonDay) onChoose(day)
  }

  function step(dayCount) {
    setTypedDay(addDaysToLisbonDay(lisbonDay, dayCount))
    onChoose(addDaysToLisbonDay(lisbonDay, dayCount))
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <Field
        label="Dia"
        error={
          isOutside
            ? `Escolha um dia entre hoje e ${formatLisbonDayWithYear(lastDay)}.`
            : undefined
        }
      >
        <Input
          type="date"
          density="backoffice"
          min={firstDay}
          max={lastDay}
          value={typedDay}
          onChange={typeDay}
          className="max-w-44"
        />
      </Field>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          density="backoffice"
          aria-label="Dia anterior"
          aria-disabled={lisbonDay <= firstDay || undefined}
          onClick={() => lisbonDay > firstDay && step(-1)}
        >
          Anterior
        </Button>
        <Button
          variant="secondary"
          density="backoffice"
          aria-label="Dia seguinte"
          aria-disabled={lisbonDay >= lastDay || undefined}
          onClick={() => lisbonDay < lastDay && step(1)}
        >
          Seguinte
        </Button>
      </div>
    </div>
  )
}
