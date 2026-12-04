import { cloneElement, useId } from 'react'
import { FieldError } from '@/components/FieldError'
import { FieldHint } from '@/components/FieldHint'
import { fieldAttributes } from '@/lib/fieldAttributes'

export function Field({ label, hint, error, children }) {
  const generatedId = useId()
  const { hintId, errorId, controlAttributes } = fieldAttributes({
    id: children.props.id ?? generatedId,
    hint,
    error,
    describedBy: children.props['aria-describedby'],
  })

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={controlAttributes.id} className="text-small font-bold">
        {label}
      </label>
      <FieldHint id={hintId}>{hint}</FieldHint>
      {cloneElement(children, controlAttributes)}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  )
}
