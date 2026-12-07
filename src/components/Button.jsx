import { buttonClasses } from '@/lib/buttonClasses'

export function Button({
  variant,
  density,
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
      className={buttonClasses({ variant, density, className })}
      {...buttonProps}
    >
      {loading ? loadingLabel : children}
    </button>
  )
}
