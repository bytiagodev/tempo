import { classNames } from '@/lib/classNames'
import { controlClasses, controlDensityClasses } from '@/lib/controlClasses'

export function Select({ density = 'public', className, ...selectProps }) {
  return (
    <select
      className={classNames(
        controlClasses,
        controlDensityClasses[density],
        className,
      )}
      {...selectProps}
    />
  )
}
