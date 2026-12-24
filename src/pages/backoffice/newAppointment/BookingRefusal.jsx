import { Button } from '@/components/Button'
import { classNames } from '@/lib/classNames'
import { formatMobilePhone } from '@/lib/contactLinks'
import { deskBookingRefusalText } from '@/lib/deskBookingOutcome'
import { dangerNoticeClasses } from '@/lib/noticeClasses'

function bringIntoView(element) {
  element?.scrollIntoView({ block: 'nearest' })
}

export function BookingRefusal({ refusal, onUsePatient }) {
  const { patient } = refusal ?? {}

  return (
    <div role="alert" className="empty:hidden">
      {refusal && (
        <div
          ref={bringIntoView}
          className={classNames(dangerNoticeClasses, 'scroll-my-4')}
        >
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
