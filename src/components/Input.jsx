import { classNames } from '@/lib/classNames'
import { controlClasses, controlDensityClasses } from '@/lib/controlClasses'

export function Input({ density = 'public', className, ...inputProps }) {
  return (
    <input
      className={classNames(
        controlClasses,
        controlDensityClasses[density],
        className,
      )}
      {...inputProps}
    />
  )
}
