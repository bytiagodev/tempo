import { Link } from '@/components/Link'
import { PhoneLink } from '@/components/PhoneLink'
import { unavailableChoiceMessages } from '@/lib/bookingMessages'
import { classNames } from '@/lib/classNames'
import { dangerNoticeClasses } from '@/lib/noticeClasses'

function bringIntoView(element) {
  element?.scrollIntoView({ block: 'nearest' })
}

export function BookingFailure({ outcome, timeStepPath }) {
  return (
    <div role="alert">
      {outcome && outcome !== 'booked' && (
        <p
          ref={bringIntoView}
          className={classNames('mb-4 scroll-my-4', dangerNoticeClasses)}
        >
          <FailureMessage outcome={outcome} timeStepPath={timeStepPath} />
        </p>
      )}
    </div>
  )
}

function FailureMessage({ outcome, timeStepPath }) {
  if (outcome === 'slot_unavailable') {
    return (
      <>
        {unavailableChoiceMessages.time}{' '}
        <Link to={timeStepPath} className="inline-block py-2">
          Ver horas livres
        </Link>
      </>
    )
  }

  if (outcome === 'too_many_bookings') {
    return (
      <>
        Este telemóvel já tem 2 marcações futuras. Para marcar mais consultas,
        ligue para o <PhoneLink className="inline-block py-2" />.
      </>
    )
  }

  return (
    <>
      Não foi possível fazer a marcação. Tente de novo ou ligue para o{' '}
      <PhoneLink className="inline-block py-2" />.
    </>
  )
}
