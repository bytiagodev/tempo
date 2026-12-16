import { classNames } from '@/lib/classNames'

const variantClasses = {
  neutral: 'bg-background-alt text-ink',
  info: 'bg-info-tint text-info',
  success: 'bg-success-tint text-success',
  warning: 'bg-warning-tint text-warning',
  danger: 'bg-danger-tint text-danger',
}

export function Badge({
  variant = 'neutral',
  className,
  children,
  ...spanProps
}) {
  return (
    <span
      className={classNames(
        'inline-flex items-center rounded-control px-3 py-0.5 text-small font-bold',
        variantClasses[variant],
        className,
      )}
      {...spanProps}
    >
      {children}
    </span>
  )
}
