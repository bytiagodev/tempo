import { useId, useLayoutEffect, useRef } from 'react'
import { Button } from '@/components/Button'
import { classNames } from '@/lib/classNames'
import { panelHeadingClasses } from '@/lib/headingClasses'

const placementClasses = {
  centre:
    'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg bg-surface p-4 text-ink shadow-overlay sm:p-6',
  fullScreen:
    'field-accent m-0 h-dvh max-h-none w-full max-w-none px-gutter py-3',
  sheet:
    'm-0 ml-auto h-dvh max-h-none w-[min(22rem,100%)] max-w-none border-l-2 border-ink bg-surface p-4 text-ink',
}

export function Dialog({
  open,
  onClose,
  title,
  density = 'public',
  placement = 'centre',
  children,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useLayoutEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    dialog.showModal()
    return () => dialog.close()
  }, [open])

  function handleCancel(event) {
    event.preventDefault()
    onClose()
  }

  function handleNativeClose(event) {
    const closedByBrowser = open && !event.currentTarget.open
    if (closedByBrowser) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClose={handleNativeClose}
      className={classNames(
        'overflow-y-auto overscroll-contain rounded-card backdrop:bg-dark/70',
        placementClasses[placement],
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2
          id={titleId}
          className={classNames(
            'min-w-0 wrap-anywhere',
            panelHeadingClasses[density],
          )}
        >
          {title}
        </h2>
        <Button
          variant="secondary"
          density={density}
          onClick={onClose}
          className="shrink-0"
        >
          Fechar
        </Button>
      </div>
      {children}
    </dialog>
  )
}
