import { classNames } from '@/lib/classNames'
import { controlClasses } from '@/lib/controlClasses'

export function Textarea({ className, ...textareaProps }) {
  return (
    <textarea
      className={classNames(controlClasses, 'min-h-32 py-2', className)}
      {...textareaProps}
    />
  )
}
