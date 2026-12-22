import { useId } from 'react'
import { classNames } from '@/lib/classNames'
import { sectionHeadingClasses } from '@/lib/headingClasses'

export function StepHeading({ step, stepCount, title, noticeId, ref }) {
  const stepNumberId = useId()
  const descriptionIds = classNames(stepNumberId, noticeId)

  return (
    <>
      <p id={stepNumberId} className="mb-1 text-ink-muted">
        Passo {step} de {stepCount}
      </p>
      <h2
        ref={ref}
        tabIndex={-1}
        aria-describedby={descriptionIds}
        className={sectionHeadingClasses.public}
      >
        {title}
      </h2>
    </>
  )
}
