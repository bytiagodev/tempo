import { useId } from 'react'
import { bookingStepCount } from '@/lib/bookingSteps'
import { classNames } from '@/lib/classNames'
import { sectionHeadingClasses } from '@/lib/headingClasses'

export function StepHeading({ step, title, ref }) {
  const stepNumberId = useId()

  return (
    <>
      <p id={stepNumberId} className="mb-1 text-ink-muted">
        Passo {step} de {bookingStepCount}
      </p>
      <h2
        ref={ref}
        tabIndex={-1}
        aria-describedby={stepNumberId}
        className={classNames('mb-4', sectionHeadingClasses.public)}
      >
        {title}
      </h2>
    </>
  )
}
