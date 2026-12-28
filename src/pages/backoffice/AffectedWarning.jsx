import { Link } from '@/components/Link'
import { agendaPath } from '@/lib/agendaAddress'
import { dayTitle } from '@/lib/agendaTexts'
import { formatLisbonTime, lisbonDayOf } from '@/lib/time'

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

export function AffectedWarning({
  title,
  appointments,
  physiotherapistId,
  today,
}) {
  return (
    <div className="border border-warning bg-warning-tint p-4 [--color-action-ink:var(--color-ink)]">
      <p className="font-bold">{title}</p>
      {appointments.length > 0 && (
        <>
          <p>
            Se guardar, continuam marcadas. Cada uma abre na agenda, noutro
            separador.
          </p>
          <ul className="mt-2 space-y-2">
            {appointments.map((appointment) => (
              <AffectedAppointment
                key={appointment.id}
                appointment={appointment}
                physiotherapistId={
                  appointment.physiotherapist_id ?? physiotherapistId
                }
                today={today}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
