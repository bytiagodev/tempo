import { statusLabels } from '@/lib/appointmentStatusLabels'
import { classNames } from '@/lib/classNames'

const statusClasses = {
  confirmada: 'text-ink',
  por_registar: 'rounded-control bg-warning-tint px-1.5 text-warning',
  concluida: 'text-success',
  faltou: 'text-danger',
  cancelada: 'text-ink-muted',
}

export function AppointmentStatus({ status, className }) {
  return (
    <span
      className={classNames(
        'text-small font-bold whitespace-nowrap',
        statusClasses[status],
        className,
      )}
    >
      {statusLabels[status]}
    </span>
  )
}
