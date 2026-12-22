import { classNames } from '@/lib/classNames'

export function StepProgress({ step, stepCount }) {
  const stepPositions = Array.from(
    { length: stepCount },
    (_, index) => index + 1,
  )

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
