import { Link } from '@/components/Link'
import { PhoneLink } from '@/components/PhoneLink'
import { unavailableChoiceMessages } from '@/lib/bookingMessages'
import { classNames } from '@/lib/classNames'
import { dangerNoticeClasses } from '@/lib/noticeClasses'

function bringIntoView(element) {
  element?.scrollIntoView({ block: 'nearest' })
}

export function BookingFailure({
  outcome,
  physiotherapistStepPath,
  timeStepPath,
}) {
  return (
    <div role="alert">
      {outcome && outcome !== 'booked' && (
        <p
          ref={bringIntoView}
          className={classNames('mb-4 scroll-my-4', dangerNoticeClasses)}
        >
          <FailureMessage
            outcome={outcome}
            physiotherapistStepPath={physiotherapistStepPath}
            timeStepPath={timeStepPath}
          />
        </p>
      )}
    </div>
  )
}

function FailureMessage({ outcome, physiotherapistStepPath, timeStepPath }) {
  if (outcome === 'physiotherapist_unavailable' && physiotherapistStepPath) {
    return (
      <>
        {unavailableChoiceMessages.physiotherapist}{' '}
        <Link to={physiotherapistStepPath} className="touch-area">
          Ver opções
        </Link>
      </>
    )
  }

  if (outcome === 'slot_unavailable') {
    return (
      <>
        {unavailableChoiceMessages.time}{' '}
        <Link to={timeStepPath} className="touch-area">
          Ver horas livres
        </Link>
      </>
    )
  }

  if (outcome === 'too_many_bookings') {
    return (
      <>
        Este telemóvel já tem 2 marcações futuras. Para marcar mais consultas,{' '}
        <PhoneLink />.
      </>
    )
  }

  return (
    <>
      Não foi possível fazer a marcação. Tente de novo ou <PhoneLink />.
    </>
  )
}
