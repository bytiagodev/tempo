import { layoutWeek, summariseWeek } from '@/lib/agendaWeek'
import { ClosedNotice } from '@/pages/backoffice/agenda/ClosedNotice'
import { WeekGrid } from '@/pages/backoffice/agenda/WeekGrid'

export function WeekContent({ days, personName, today, physiotherapistId }) {
  const { appointmentCount, closed, closureReasons } = summariseWeek(days)
  const nothingToDraw = closed && appointmentCount === 0

  return (
    <div className="flex flex-col gap-4">
      {closed && (
        <ClosedNotice
          message="A clínica está fechada nesta semana."
          reasons={closureReasons}
        />
      )}
      {!closed && appointmentCount === 0 && <p>Sem consultas nesta semana.</p>}
      <WeekGrid
        days={days}
        layout={nothingToDraw ? null : layoutWeek(days)}
        personName={personName}
        today={today}
        physiotherapistId={physiotherapistId}
      />
    </div>
  )
}
