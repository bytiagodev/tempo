import { Button } from '@/components/Button'
import { formatMobilePhone } from '@/lib/contactLinks'
import { deskBookingRefusalText } from '@/lib/deskBookingOutcome'
import { dangerNoticeClasses } from '@/lib/noticeClasses'

export function BookingRefusal({ refusal, onUsePatient }) {
  const { patient } = refusal ?? {}

  return (
    <div role="alert" className="empty:hidden">
      {refusal && (
        <div className={dangerNoticeClasses}>
          <p>{deskBookingRefusalText(refusal.outcome)}</p>
          {patient && (
            <>
              <p className="my-2 wrap-anywhere text-ink">
                {patient.full_name}, {formatMobilePhone(patient.phone)}
              </p>
              <Button
                variant="secondary"
                density="backoffice"
                className="bg-surface"
                onClick={() => onUsePatient(patient)}
              >
                Usar este paciente
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
