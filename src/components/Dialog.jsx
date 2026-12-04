import { useId, useLayoutEffect, useRef } from 'react'
import { Button } from '@/components/Button'
import { panelHeadingClasses } from '@/lib/headingClasses'

export function Dialog({ open, onClose, title, density = 'public', children }) {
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
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-card bg-surface p-4 text-ink shadow-overlay backdrop:bg-ink/60 sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={titleId} className={panelHeadingClasses[density]}>
          {title}
        </h2>
        <Button variant="secondary" density={density} onClick={onClose}>
          Fechar
        </Button>
      </div>
      {children}
    </dialog>
  )
}
