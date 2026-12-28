import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/Button'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { useWorkingHoursSave } from '@/hooks/useWorkingHoursSave'
import { lisbonDayOf } from '@/lib/time'
import {
  findFirstError,
  suggestPeriod,
  weekdays,
  weekErrors,
} from '@/lib/workingHours'
import { DayPeriods } from '@/pages/backoffice/workingHours/DayPeriods'
import {
  addPeriodId,
  periodStartId,
} from '@/pages/backoffice/workingHours/periodIds'
import { SaveResult } from '@/pages/backoffice/workingHours/SaveResult'

const withKey = (period) => ({ ...period, key: crypto.randomUUID() })

function withKeys(week) {
  return Object.fromEntries(
    weekdays.map(({ number }) => [number, week[number].map(withKey)]),
  )
}

export function WeekEditor({ physiotherapistId, openedWeek, onShowCurrent }) {
  const [week, setWeek] = useState(() => withKeys(openedWeek))
  const [showsErrors, setShowsErrors] = useState(false)
  const focusIdRef = useRef(null)
  const noticeRef = useRef(null)
  const today = lisbonDayOf(useCurrentTime())
  const save = useWorkingHoursSave({ physiotherapistId, openedWeek })
  const errors = showsErrors ? weekErrors(week) : undefined
  const { result } = save

  useEffect(() => {
    if (!focusIdRef.current) return

    document.getElementById(focusIdRef.current)?.focus()
    focusIdRef.current = null
  }, [week])

  useEffect(() => {
    if (result && result.outcome !== 'saved') noticeRef.current?.focus()
  }, [result])

  function changeDay(weekday, periods) {
    save.dismissResult()
    setWeek({ ...week, [weekday]: periods })
  }

  function changePeriod(weekday, key, change) {
    changeDay(
      weekday,
      week[weekday].map((period) =>
        period.key === key ? { ...period, ...change } : period,
      ),
    )
  }

  function removePeriod(weekday, key) {
    focusIdRef.current = addPeriodId(weekday)
    changeDay(
      weekday,
      week[weekday].filter((period) => period.key !== key),
    )
  }

  function addPeriod(weekday) {
    const period = withKey(suggestPeriod(week[weekday]))

    focusIdRef.current = periodStartId(period.key)
    changeDay(weekday, [...week[weekday], period])
  }

  function submit(event) {
    event.preventDefault()
    const firstError = findFirstError(weekErrors(week))

    if (!firstError) {
      save.send(week)
      return
    }

    setShowsErrors(true)
    const { key } = week[firstError.weekday][firstError.position]
    document.getElementById(periodStartId(key)).focus()
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <fieldset disabled={save.isSending}>
        <ul className="divide-y divide-border border-y border-border">
          {weekdays.map((day) => (
            <DayPeriods
              key={day.number}
              day={day}
              periods={week[day.number]}
              errors={errors?.[day.number]}
              onChange={(key, change) => changePeriod(day.number, key, change)}
              onRemove={(key) => removePeriod(day.number, key)}
              onAdd={() => addPeriod(day.number)}
            />
          ))}
        </ul>
      </fieldset>
      <SaveResult
        result={result}
        noticeRef={noticeRef}
        physiotherapistId={physiotherapistId}
        today={today}
        onShowCurrent={onShowCurrent}
      />
      <Button
        type="submit"
        density="backoffice"
        loading={save.isSending}
        loadingLabel="A guardar"
        className="min-h-12 sm:self-start sm:px-8"
      >
        {result?.outcome === 'affected' && result.appointments.length > 0
          ? 'Guardar mesmo assim'
          : 'Guardar horário'}
      </Button>
    </form>
  )
}
