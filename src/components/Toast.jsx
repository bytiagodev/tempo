import { useEffect, useEffectEvent } from 'react'
import { Button } from '@/components/Button'
import { classNames } from '@/lib/classNames'

const variantClasses = {
  success: 'border-success bg-success-tint text-success',
  info: 'border-info bg-info-tint text-info',
  error: 'border-danger bg-danger-tint text-danger',
}

export function Toast({
  message,
  variant = 'success',
  onDismiss,
  hideAfterMilliseconds,
  density = 'public',
}) {
  const isError = variant === 'error'
  const hidesItself = Boolean(message && hideAfterMilliseconds && !isError)
  const dismiss = useEffectEvent(() => onDismiss())

  useEffect(() => {
    if (!hidesItself) return
    const timer = setTimeout(dismiss, hideAfterMilliseconds)
    return () => clearTimeout(timer)
  }, [hidesItself, hideAfterMilliseconds, message])

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 sm:left-auto sm:w-96">
      <div
        className={
          message
            ? classNames(
                'flex items-center justify-between gap-4 rounded-card border-2 p-4 shadow-overlay',
                variantClasses[variant],
              )
            : undefined
        }
      >
        <div className="text-body-ui font-bold">
          <p role="status">{!isError && message}</p>
          <p role="alert">{isError && message}</p>
        </div>
        {message && (
          <Button variant="secondary" density={density} onClick={onDismiss}>
            Fechar
          </Button>
        )}
      </div>
    </div>
  )
}
