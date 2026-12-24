import { ButtonLink } from '@/components/ButtonLink'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { moveAppointmentPath } from '@/lib/agendaAddress'
import { canCancel, canMove } from '@/lib/appointmentStatus'
import { lisbonDayOf } from '@/lib/time'

export function AppointmentActions({ appointment, agenda, onAskToCancel }) {
  const currentTime = useCurrentTime()

  if (!canCancel(appointment)) return null

  return (
    <div className="flex flex-col items-start gap-8">
      {canMove(appointment, currentTime) && (
        <ButtonLink
          to={moveAppointmentPath({
            appointmentId: appointment.id,
            lisbonDay: lisbonDayOf(appointment.startsAt),
          })}
          replace
          state={{ agenda }}
          variant="secondary"
          density="backoffice"
          className="self-stretch"
        >
          Remarcar
        </ButtonLink>
      )}
      <button
        type="button"
        onClick={onAskToCancel}
        className="min-h-10 cursor-pointer rounded-control font-bold text-danger underline underline-offset-4 hover:decoration-3"
      >
        Cancelar consulta
      </button>
    </div>
  )
}
