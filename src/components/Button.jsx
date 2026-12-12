import { buttonClasses } from '@/lib/buttonClasses'

function ignoreClick(event) {
  event.preventDefault()
}

export function Button({
  variant,
  density,
  type = 'button',
  loading = false,
  loadingLabel = 'A enviar',
  disabled = false,
  className,
  onClick,
  children,
  ...buttonProps
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={loading ? ignoreClick : onClick}
      className={buttonClasses({ variant, density, className })}
      {...buttonProps}
    >
      {loading ? loadingLabel : children}
    </button>
  )
}
