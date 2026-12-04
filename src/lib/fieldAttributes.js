import { classNames } from '@/lib/classNames'

export function fieldAttributes({ id, hint, error, describedBy }) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined

  return {
    hintId,
    errorId,
    controlAttributes: {
      id,
      'aria-describedby': classNames(describedBy, hintId, errorId) || undefined,
      'aria-invalid': error ? true : undefined,
    },
  }
}
