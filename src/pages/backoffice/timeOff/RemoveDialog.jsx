import { useEffect } from 'react'
import { useFetcher } from 'react-router'
import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { dangerNoticeClasses } from '@/lib/noticeClasses'
import { removeTimeOffPath } from '@/lib/timeOffAction'

export function RemoveDialog({ absence, onRemoved, onClose }) {
  const fetcher = useFetcher()
  const isSending = fetcher.state !== 'idle'
  const outcome = fetcher.data?.outcome

  useEffect(() => {
    if (outcome === 'removed') onRemoved()
  }, [outcome, onRemoved])

  function remove() {
    fetcher.submit(
      { timeOffId: absence.id },
      {
        method: 'post',
        action: removeTimeOffPath,
        encType: 'application/json',
      },
    )
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Remover ausência?"
      density="backoffice"
    >
      <div className="flex flex-col gap-4 text-body-ui">
        <p className="wrap-anywhere">
          <strong>{absence.period}</strong>
          <br />
          {absence.who}
          {absence.reason && `, ${absence.reason}`}
        </p>
        <p>
          Este período volta a abrir para marcações, se não houver outra
          ausência que o cubra.
        </p>
        <div role="alert" className="empty:hidden">
          {!isSending && outcome === 'failed' && (
            <p className={dangerNoticeClasses}>
              Não foi possível remover. Tente de novo.
            </p>
          )}
        </div>
        <Button
          variant="danger"
          density="backoffice"
          loading={isSending}
          loadingLabel="A remover"
          onClick={remove}
          className="min-h-12"
        >
          Remover ausência
        </Button>
      </div>
    </Dialog>
  )
}
