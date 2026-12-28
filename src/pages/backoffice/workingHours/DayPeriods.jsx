import { useId } from 'react'
import { FieldError } from '@/components/FieldError'
import { Select } from '@/components/Select'
import { maximumPeriodsPerDay, timeChoices } from '@/lib/workingHours'
import {
  addPeriodId,
  periodStartId,
} from '@/pages/backoffice/workingHours/periodIds'

const textButtonClasses =
  'min-h-10 cursor-pointer rounded-control px-1 text-body-ui text-action-ink underline underline-offset-4 hover:decoration-3'

function TimeSelect({ value, onChange, ...selectProps }) {
  const choices = timeChoices.includes(value)
    ? timeChoices
    : [value, ...timeChoices]

  return (
    <div className="w-24 sm:w-28">
      <Select
        density="backoffice"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...selectProps}
      >
        {choices.map((time) => (
          <option key={time} value={time}>
            {time}
          </option>
        ))}
      </Select>
    </div>
  )
}

function PeriodRow({ day, number, period, error, onChange, onRemove }) {
  const errorId = useId()
  const dayName = day.name.toLowerCase()
  const invalidAttributes = error
    ? { 'aria-invalid': true, 'aria-describedby': errorId }
    : {}

  return (
    <li className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <TimeSelect
          id={periodStartId(period.key)}
          aria-label={`${day.name}, período ${number}, início`}
          value={period.startsAt}
          onChange={(startsAt) => onChange({ startsAt })}
          {...invalidAttributes}
        />
        <span aria-hidden="true">às</span>
        <TimeSelect
          aria-label={`${day.name}, período ${number}, fim`}
          value={period.endsAt}
          onChange={(endsAt) => onChange({ endsAt })}
          {...invalidAttributes}
        />
        <button
          type="button"
          aria-label={`Remover o período ${number} de ${dayName}`}
          onClick={onRemove}
          className={textButtonClasses}
        >
          Remover
        </button>
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </li>
  )
}

export function DayPeriods({
  day,
  periods,
  errors,
  onChange,
  onRemove,
  onAdd,
}) {
  const headingId = useId()

  return (
    <li
      aria-labelledby={headingId}
      className="grid items-start gap-x-4 gap-y-2 py-4 md:grid-cols-[10rem_1fr]"
    >
      <h2 id={headingId} className="flex items-center font-bold md:min-h-10">
        {day.name}
      </h2>
      <div className="flex flex-col items-start gap-2">
        {periods.length === 0 ? (
          <p className="flex min-h-10 items-center text-ink-muted">
            Não trabalha
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {periods.map((period, position) => (
              <PeriodRow
                key={period.key}
                day={day}
                number={position + 1}
                period={period}
                error={errors?.[position]}
                onChange={(change) => onChange(period.key, change)}
                onRemove={() => onRemove(period.key)}
              />
            ))}
          </ul>
        )}
        {periods.length < maximumPeriodsPerDay && (
          <button
            type="button"
            id={addPeriodId(day.number)}
            aria-label={`Adicionar período de ${day.name.toLowerCase()}`}
            onClick={onAdd}
            className={textButtonClasses}
          >
            Adicionar período
          </button>
        )}
      </div>
    </li>
  )
}
