import { classNames } from '@/lib/classNames'

const baseClasses =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border-2 py-1 text-body-ui font-bold disabled:cursor-not-allowed disabled:border-border-strong disabled:bg-background-alt disabled:text-ink-muted aria-disabled:cursor-not-allowed aria-disabled:border-border-strong aria-disabled:bg-background-alt aria-disabled:text-ink-muted not-disabled:not-aria-disabled:active:translate-y-px'

const variantClasses = {
  primary:
    'border-action bg-action text-on-action not-disabled:not-aria-disabled:hover:border-action-hover not-disabled:not-aria-disabled:hover:bg-action-hover not-disabled:not-aria-disabled:hover:text-on-action-hover',
  secondary:
    'border-ink text-ink not-disabled:not-aria-disabled:hover:bg-ink not-disabled:not-aria-disabled:hover:text-surface',
  danger:
    'border-danger bg-danger text-surface not-disabled:not-aria-disabled:hover:bg-surface not-disabled:not-aria-disabled:hover:text-danger not-disabled:not-aria-disabled:active:bg-danger-tint not-disabled:not-aria-disabled:active:text-danger',
}

const densityClasses = {
  public: 'min-h-12 px-6',
  compact: 'min-h-12 px-3 sm:px-6',
  backoffice: 'min-h-10 px-4',
}

export const textButtonClasses =
  'min-h-10 cursor-pointer rounded-control px-1 text-body-ui text-action-ink underline underline-offset-4 hover:decoration-3'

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
