import { Button } from '@/components/Button'
import { dangerNoticeClasses } from '@/lib/noticeClasses'
import {
  affectedWarningTitle,
  workingHoursRefusalText,
} from '@/lib/workingHoursOutcome'
import { AffectedWarning } from '@/pages/backoffice/AffectedWarning'

function Refusal({ outcome, onShowCurrent }) {
  return (
    <div className={dangerNoticeClasses}>
      <p>{workingHoursRefusalText(outcome)}</p>
      {(outcome === 'hours_changed' ||
        outcome === 'physiotherapist_unavailable') && (
        <Button
          variant="secondary"
          density="backoffice"
          className="mt-3"
          onClick={onShowCurrent}
        >
          Ver o horário atual
        </Button>
      )}
    </div>
  )
}

export function SaveResult({
  result,
  noticeRef,
  physiotherapistId,
  today,
  onShowCurrent,
}) {
  const isSaved = result?.outcome === 'saved'

  return (
    <>
      <div role="status" className="empty:hidden">
        {isSaved && <p className="font-bold text-success">Horário guardado.</p>}
      </div>
      <div role="alert" className="empty:hidden">
        {result && !isSaved && (
          <div ref={noticeRef} tabIndex={-1}>
            {result.outcome === 'affected' ? (
              <AffectedWarning
                title={affectedWarningTitle(result)}
                appointments={result.appointments}
                physiotherapistId={physiotherapistId}
                today={today}
              />
            ) : (
              <Refusal outcome={result.outcome} onShowCurrent={onShowCurrent} />
            )}
          </div>
        )}
      </div>
    </>
  )
}
