import { dayTitle } from '@/lib/agendaTexts'
import { formatLisbonTime, lisbonDayOf } from '@/lib/time'

export function AppointmentMoment({ start, end, physiotherapistName, today }) {
  return (
    <>
      <span className="block first-letter:uppercase">
        {dayTitle(lisbonDayOf(start), today)}
      </span>
      <span className="block font-bold tabular-nums">
        {formatLisbonTime(start)}–{formatLisbonTime(end)}
      </span>
      <span className="block wrap-anywhere">{physiotherapistName}</span>
    </>
  )
}
