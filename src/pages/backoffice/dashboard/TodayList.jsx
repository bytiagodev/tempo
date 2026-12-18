import { statusLabels } from '@/lib/appointmentStatusLabels'
import { classNames } from '@/lib/classNames'
import { formatLisbonTime } from '@/lib/time'

const statusClasses = {
  confirmada: 'text-ink',
  concluida: 'text-success',
  faltou: 'text-danger',
  cancelada: 'text-ink-muted',
}

function AppointmentRow({ appointment }) {
  const cancelled = appointment.status === 'cancelada'

  return (
    <li
      className={classNames(
        'grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_7rem]',
        cancelled && 'text-ink-muted',
      )}
    >
      <time
        dateTime={appointment.startsAt}
        className="row-span-3 font-bold tabular-nums sm:row-span-2"
      >
        {formatLisbonTime(appointment.startsAt)}
      </time>
      <span
        className={classNames(
          'font-bold wrap-anywhere',
          cancelled && 'line-through',
        )}
      >
        {appointment.patientName}
      </span>
      <span className="text-small wrap-anywhere">
        {appointment.serviceName}
      </span>
      <span
        className={classNames(
          'col-start-2 text-small font-bold sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:text-right',
          statusClasses[appointment.status],
        )}
      >
        {statusLabels[appointment.status]}
      </span>
    </li>
  )
}

export function TodayList({ appointments }) {
  if (appointments.length === 0) {
    return <p className="text-ink-muted">Sem consultas hoje.</p>
  }

  return (
    <ol className="divide-y divide-border border-y border-border">
      {appointments.map((appointment) => (
        <AppointmentRow key={appointment.id} appointment={appointment} />
      ))}
    </ol>
  )
}
