import { classNames } from '@/lib/classNames'

const baseClasses =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border-2 py-1 text-body-ui font-bold disabled:cursor-not-allowed disabled:border-border-strong disabled:bg-background-alt disabled:text-ink-muted enabled:active:translate-y-px'

const variantClasses = {
  primary:
    'border-primary bg-primary text-surface enabled:hover:border-primary-hover enabled:hover:bg-primary-hover',
  secondary:
    'border-primary bg-surface text-primary enabled:hover:bg-primary-tint',
  danger:
    'border-danger bg-danger text-surface enabled:hover:bg-surface enabled:hover:text-danger enabled:active:bg-danger-tint enabled:active:text-danger',
}

const densityClasses = {
  public: 'min-h-12 px-6',
  backoffice: 'min-h-10 px-4',
}

export function Button({
  variant = 'primary',
  density = 'public',
  type = 'button',
  loading = false,
  loadingLabel = 'A enviar',
  disabled = false,
  className,
  children,
  ...buttonProps
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={classNames(
        baseClasses,
        variantClasses[variant],
        densityClasses[density],
        className,
      )}
      {...buttonProps}
    >
      {loading ? loadingLabel : children}
    </button>
  )
}
