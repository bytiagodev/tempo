import { bookingStepCount } from '@/lib/bookingSteps'
import { classNames } from '@/lib/classNames'

const stepPositions = Array.from(
  { length: bookingStepCount },
  (_, index) => index + 1,
)

export function StepProgress({ step }) {
  return (
    <div aria-hidden="true" className="mb-2 flex gap-1.5">
      {stepPositions.map((position) => (
        <span
          key={position}
          className={classNames(
            'h-2 flex-1 rounded-pill',
            position <= step ? 'bg-ink' : 'bg-border',
          )}
        />
      ))}
    </div>
  )
}
