import { Link } from 'react-router'
import { useAppointmentLink } from '@/hooks/useAppointmentLink'
import { absenceText } from '@/lib/agendaTexts'
import { classNames } from '@/lib/classNames'
import { formatLisbonTime } from '@/lib/time'
import { AppointmentStatus } from '@/pages/backoffice/AppointmentStatus'

const appointmentClasses = {
  confirmada: 'border-border-strong border-l-ink',
  por_registar: 'border-border-strong border-l-warning',
  concluida: 'border-border-strong border-l-border-strong',
  faltou: 'border-border-strong border-l-danger',
  cancelada: 'border-dashed border-border-strong text-ink-muted',
}

export function AppointmentCard({ appointment, compact, children }) {
  const cancelled = appointment.status === 'cancelada'
  const linkProps = useAppointmentLink(appointment.id)

  return (
    <Link
      {...linkProps}
      aria-haspopup="dialog"
      className={classNames(
        'block h-full min-h-10 rounded-control border border-l-4 bg-surface hover:bg-background-alt focus-visible:-outline-offset-3',
        compact ? 'px-1 py-0.5' : 'px-2 py-2 md:py-0.5',
        appointmentClasses[appointment.status],
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <p className="text-small font-bold tabular-nums">
          <time dateTime={appointment.startsAt} className="whitespace-nowrap">
            {formatLisbonTime(appointment.start)}
          </time>
          {'–'}
          <time dateTime={appointment.endsAt} className="whitespace-nowrap">
            {formatLisbonTime(appointment.end)}
          </time>
        </p>
        <AppointmentStatus status={appointment.status} />
      </div>
      <p
        className={classNames(
          'font-bold wrap-anywhere',
          compact && 'text-small',
          cancelled && 'line-through',
        )}
      >
        {appointment.patientName}
      </p>
      <p
        className={classNames(
          'text-small wrap-anywhere',
          compact && 'max-[90rem]:sr-only',
        )}
      >
        {appointment.serviceName}
      </p>
      {children}
    </Link>
  )
}

export function AbsenceLabel({ absence, children }) {
  return (
    <div className="inline-block max-w-full rounded-control bg-surface px-2 py-0.5">
      <p className="text-small font-bold wrap-anywhere">
        {absenceText(absence)}
      </p>
      {children}
    </div>
  )
}
