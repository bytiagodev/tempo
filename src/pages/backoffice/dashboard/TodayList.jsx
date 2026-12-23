import { Link } from 'react-router'
import { agendaPath } from '@/lib/agendaAddress'
import { classNames } from '@/lib/classNames'
import { formatLisbonTime } from '@/lib/time'
import { AppointmentStatus } from '@/pages/backoffice/AppointmentStatus'

function AppointmentRow({ appointment, lisbonDay, showPhysiotherapist }) {
  const cancelled = appointment.status === 'cancelada'

  return (
    <li>
      <Link
        to={agendaPath({ lisbonDay, appointmentId: appointment.id })}
        className={classNames(
          'grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 py-3 hover:bg-background-alt focus-visible:-outline-offset-3 sm:grid-cols-[4rem_minmax(0,1fr)_7rem]',
          cancelled && 'text-ink-muted',
        )}
      >
        <time
          dateTime={appointment.startsAt}
          className="row-span-4 font-bold tabular-nums sm:row-span-3"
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
        <span className="col-start-2 text-small wrap-anywhere">
          {appointment.serviceName}
        </span>
        {showPhysiotherapist && (
          <span className="col-start-2 text-small wrap-anywhere text-ink-muted">
            {appointment.physiotherapistName}
          </span>
        )}
        <AppointmentStatus
          status={appointment.status}
          className="col-start-2 self-start justify-self-start sm:col-start-3 sm:row-span-3 sm:row-start-1 sm:justify-self-end"
        />
      </Link>
    </li>
  )
}

export function TodayList({ appointments, lisbonDay, showPhysiotherapist }) {
  if (appointments.length === 0) {
    return <p className="text-ink-muted">Sem consultas hoje.</p>
  }

  return (
    <ol className="divide-y divide-border border-y border-border">
      {appointments.map((appointment) => (
        <AppointmentRow
          key={appointment.id}
          appointment={appointment}
          lisbonDay={lisbonDay}
          showPhysiotherapist={showPhysiotherapist}
        />
      ))}
    </ol>
  )
}
