import { findAppointment } from '@/lib/agenda'
import { formatTimeRange } from '@/lib/agendaTexts'
import { StatusChangeMessage } from '@/pages/backoffice/agenda/StatusChangeMessage'

function MissingAppointmentNotice({ wholeWeek }) {
  return (
    <p
      role="status"
      className="mb-4 max-w-reading bg-background-alt px-4 py-2 font-bold"
    >
      {wholeWeek
        ? 'A consulta pedida não está nesta semana.'
        : 'A consulta pedida não está neste dia.'}{' '}
      Confirme o endereço ou procure-a noutro dia.
    </p>
  )
}

function UnseenFailureNotice({ appointment, result }) {
  return (
    <div className="mb-4 max-w-reading">
      <p className="font-bold wrap-anywhere">
        {appointment.patientName}, {formatTimeRange(appointment)}
      </p>
      <StatusChangeMessage result={result} />
    </div>
  )
}

export function AppointmentNotices({ agendaData, openId, isMissing, result }) {
  const failedElsewhere =
    result && result.outcome !== 'changed' && result.appointmentId !== openId
  const failedAppointment =
    failedElsewhere &&
    agendaData.agenda &&
    findAppointment(agendaData, result.appointmentId)

  return (
    <>
      {isMissing && (
        <MissingAppointmentNotice wholeWeek={agendaData.week !== null} />
      )}
      {failedAppointment && (
        <UnseenFailureNotice appointment={failedAppointment} result={result} />
      )}
    </>
  )
}
