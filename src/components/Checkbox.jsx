import { useId } from 'react'
import { FieldError } from '@/components/FieldError'
import { FieldHint } from '@/components/FieldHint'
import { classNames } from '@/lib/classNames'
import { fieldAttributes } from '@/lib/fieldAttributes'

export function Checkbox({
  label,
  hint,
  error,
  id,
  className,
  'aria-describedby': describedBy,
  ...inputProps
}) {
  const generatedId = useId()
  const { hintId, errorId, controlAttributes } = fieldAttributes({
    id: id ?? generatedId,
    hint,
    error,
    describedBy,
  })

  return (
    <div className={classNames('flex flex-col gap-1', className)}>
      <label className="group flex min-h-12 cursor-pointer items-center gap-3 has-disabled:cursor-not-allowed has-disabled:text-ink-muted">
        <span className="relative flex shrink-0">
          <input
            type="checkbox"
            className="peer size-6 cursor-pointer appearance-none rounded-control border-2 border-border-strong bg-surface checked:border-primary checked:bg-primary enabled:hover:border-primary disabled:cursor-not-allowed disabled:bg-background-alt disabled:checked:border-ink-muted disabled:checked:bg-ink-muted aria-invalid:border-danger aria-invalid:enabled:hover:border-danger"
            {...inputProps}
            {...controlAttributes}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className="pointer-events-none absolute inset-0 hidden size-6 text-surface peer-checked:block"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <span className="text-body-ui">{label}</span>
      </label>
      <FieldHint id={hintId}>{hint}</FieldHint>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  )
}
