import { Button } from '@/components/Button'
import { Link } from '@/components/Link'
import { agendaPath } from '@/lib/agendaAddress'
import { dayTitle } from '@/lib/agendaTexts'
import { dangerNoticeClasses } from '@/lib/noticeClasses'
import { formatLisbonTime, lisbonDayOf } from '@/lib/time'
import {
  affectedWarningTitle,
  workingHoursRefusalText,
} from '@/lib/workingHoursOutcome'

function AffectedAppointment({ appointment, physiotherapistId, today }) {
  const lisbonDay = lisbonDayOf(appointment.starts_at)

  return (
    <li>
      <Link
        to={agendaPath({
          lisbonDay,
          physiotherapistId,
          appointmentId: appointment.id,
        })}
        target="_blank"
        className="inline-flex min-h-10 items-center"
      >
        {dayTitle(lisbonDay, today)}, {formatLisbonTime(appointment.starts_at)},{' '}
        {appointment.patient_name}
      </Link>
    </li>
  )
}

function AffectedWarning({ result, physiotherapistId, today }) {
  return (
    <div className="border border-warning bg-warning-tint p-4 [--color-action-ink:var(--color-ink)]">
      <p className="font-bold">{affectedWarningTitle(result)}</p>
      {result.appointments.length > 0 && (
        <>
          <p>
            Se guardar, continuam marcadas. Cada uma abre na agenda, noutro
            separador.
          </p>
          <ul className="mt-2 space-y-2">
            {result.appointments.map((appointment) => (
              <AffectedAppointment
                key={appointment.id}
                appointment={appointment}
                physiotherapistId={physiotherapistId}
                today={today}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function Refusal({ outcome, onShowCurrent }) {
  return (
    <div className={dangerNoticeClasses}>
      <p>{workingHoursRefusalText(outcome)}</p>
      {(outcome === 'hours_changed' ||
        outcome === 'physiotherapist_unavailable') && (
        <Button
          variant="secondary"
          density="backoffice"
          className="mt-3"
          onClick={onShowCurrent}
        >
          Ver o horário atual
        </Button>
      )}
    </div>
  )
}

export function SaveResult({
  result,
  noticeRef,
  physiotherapistId,
  today,
  onShowCurrent,
}) {
  const isSaved = result?.outcome === 'saved'

  return (
    <>
      <div role="status" className="empty:hidden">
        {isSaved && <p className="font-bold text-success">Horário guardado.</p>}
      </div>
      <div role="alert" className="empty:hidden">
        {result && !isSaved && (
          <div ref={noticeRef} tabIndex={-1}>
            {result.outcome === 'affected' ? (
              <AffectedWarning
                result={result}
                physiotherapistId={physiotherapistId}
                today={today}
              />
            ) : (
              <Refusal outcome={result.outcome} onShowCurrent={onShowCurrent} />
            )}
          </div>
        )}
      </div>
    </>
  )
}
