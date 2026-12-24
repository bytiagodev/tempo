import { moveRefusalText } from '@/lib/moveAppointmentOutcome'
import { dangerNoticeClasses } from '@/lib/noticeClasses'
import { classNames } from '@/lib/classNames'

function bringIntoView(element) {
  element?.scrollIntoView({ block: 'nearest' })
}

export function MoveRefusal({ refusal }) {
  return (
    <div role="alert" className="empty:hidden">
      {refusal && (
        <p
          ref={bringIntoView}
          className={classNames(dangerNoticeClasses, 'scroll-my-4')}
        >
          {moveRefusalText(refusal.outcome)}
        </p>
      )}
    </div>
  )
}
