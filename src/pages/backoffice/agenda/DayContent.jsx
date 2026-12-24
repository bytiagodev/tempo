import { columnTemplate, layoutDay } from '@/lib/agendaLayout'
import { absenceText } from '@/lib/agendaTexts'
import { classNames } from '@/lib/classNames'
import { ClosedNotice } from '@/pages/backoffice/agenda/ClosedNotice'
import { DayTimeline } from '@/pages/backoffice/agenda/DayTimeline'
import { PeopleHeader } from '@/pages/backoffice/agenda/PeopleHeader'

export function DayContent({ agenda, shownPeople }) {
  const appointmentCount = shownPeople.reduce(
    (count, person) => count + person.appointments.length,
    0,
  )
  const layout = layoutDay(shownPeople)
  const showDay = layout && !(agenda.closed && appointmentCount === 0)
  const partialClosures = agenda.closed ? [] : agenda.clinicAbsences
  const closureReasons = [
    ...new Set(
      agenda.clinicAbsences.map((absence) => absence.reason).filter(Boolean),
    ),
  ]

  return (
    <div className="flex flex-col gap-4">
      {agenda.closed && (
        <ClosedNotice
          message="A clínica está fechada neste dia."
          reasons={closureReasons}
        />
      )}
      {!agenda.closed && appointmentCount === 0 && (
        <p>Sem consultas neste dia.</p>
      )}
      {partialClosures.map((absence) => (
        <p
          key={absence.start}
          className="max-w-reading bg-background-alt px-4 py-2 font-bold"
        >
          {absenceText(absence)}
        </p>
      ))}
      {showDay && (
        <div
          style={{ '--columns': columnTemplate(layout.columns) }}
          className={classNames(
            'flex flex-col gap-2',
            shownPeople.length === 1 && 'max-w-3xl',
          )}
        >
          <PeopleHeader columns={layout.columns} />
          <DayTimeline layout={layout} showName={shownPeople.length > 1} />
        </div>
      )}
      {!layout && !agenda.closed && (
        <PeopleHeader
          columns={shownPeople.map((person) => ({
            person,
            columnLines: [],
          }))}
        />
      )}
    </div>
  )
}
