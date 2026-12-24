import { useId } from 'react'
import { FieldError } from '@/components/FieldError'
import { panelHeadingClasses } from '@/lib/headingClasses'

export function ChoiceSection({ sectionRef, title, error, children }) {
  const errorId = useId()

  return (
    <fieldset
      ref={sectionRef}
      aria-describedby={error ? errorId : undefined}
      className="min-w-0"
    >
      <legend className="mb-2">
        <h2 className={panelHeadingClasses.backoffice}>{title}</h2>
      </legend>
      <div className="flex flex-col gap-3">
        <FieldError id={errorId}>{error}</FieldError>
        {children}
      </div>
    </fieldset>
  )
}
