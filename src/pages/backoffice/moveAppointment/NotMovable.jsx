import { ButtonLink } from '@/components/ButtonLink'
import { AppointmentStatus } from '@/pages/backoffice/AppointmentStatus'
import { AppointmentMoment } from '@/pages/backoffice/moveAppointment/AppointmentMoment'
import { MoveRefusal } from '@/pages/backoffice/moveAppointment/MoveRefusal'

export function NotMovable({
  appointment,
  reason,
  refusal,
  appointmentPath,
  today,
}) {
  return (
    <div className="flex max-w-reading flex-col items-start gap-4">
      {refusal ? <MoveRefusal refusal={refusal} /> : <p>{reason}</p>}
      {appointment && (
        <>
          <p className="wrap-anywhere">
            <strong className="block">{appointment.patientName}</strong>
            <AppointmentMoment
              start={appointment.startsAt}
              end={appointment.endsAt}
              physiotherapistName={appointment.physiotherapistName}
              today={today}
            />
          </p>
          <AppointmentStatus status={appointment.status} />
          <ButtonLink to={appointmentPath} replace density="backoffice">
            Ver a consulta
          </ButtonLink>
        </>
      )}
    </div>
  )
}
