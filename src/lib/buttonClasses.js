import { classNames } from '@/lib/classNames'

const baseClasses =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border-2 py-1 text-body-ui font-bold disabled:cursor-not-allowed disabled:border-border-strong disabled:bg-background-alt disabled:text-ink-muted not-disabled:active:translate-y-px'

const variantClasses = {
  primary:
    'border-primary bg-primary text-surface not-disabled:hover:border-primary-hover not-disabled:hover:bg-primary-hover',
  secondary:
    'border-primary bg-surface text-primary not-disabled:hover:bg-primary-tint',
  danger:
    'border-danger bg-danger text-surface not-disabled:hover:bg-surface not-disabled:hover:text-danger not-disabled:active:bg-danger-tint not-disabled:active:text-danger',
}

const densityClasses = {
  public: 'min-h-12 px-6',
  compact: 'min-h-12 px-3 sm:px-6',
  backoffice: 'min-h-10 px-4',
}

export function buttonClasses({
  variant = 'primary',
  density = 'public',
  className,
} = {}) {
  return classNames(
    baseClasses,
    variantClasses[variant],
    densityClasses[density],
    className,
  )
}
