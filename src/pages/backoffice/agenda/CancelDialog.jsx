import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { dayTitle } from '@/lib/agendaTexts'
import { formatLisbonTime, lisbonDayOf } from '@/lib/time'
import { CallPatientNotice } from '@/pages/backoffice/agenda/CallPatientNotice'
import { StatusChangeMessage } from '@/pages/backoffice/agenda/StatusChangeMessage'

export function CancelDialog({ appointment, today, statusChange, onClose }) {
  const { isSaving, result, changeStatus } = statusChange
  const ownFailure =
    result?.appointmentId === appointment.id && result.newStatus === 'cancelada'
      ? result
      : undefined

  return (
    <Dialog
      open
      onClose={onClose}
      title="Cancelar consulta?"
      density="backoffice"
    >
      <div className="flex flex-col gap-4 text-body-ui">
        <p className="wrap-anywhere">
          <strong>{appointment.patientName}</strong>,{' '}
          {dayTitle(lisbonDayOf(appointment.startsAt), today)}, às{' '}
          {formatLisbonTime(appointment.startsAt)}.
        </p>
        <CallPatientNotice phone={appointment.patientPhone}>
          A Tempo não avisa o paciente do cancelamento.
        </CallPatientNotice>
        <StatusChangeMessage result={ownFailure} />
        <Button
          variant="danger"
          density="backoffice"
          loading={isSaving}
          loadingLabel="A cancelar"
          onClick={() => changeStatus(appointment, 'cancelada')}
          className="min-h-12"
        >
          Cancelar consulta
        </Button>
      </div>
    </Dialog>
  )
}
