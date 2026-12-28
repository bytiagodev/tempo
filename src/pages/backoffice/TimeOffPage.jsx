import { useCallback, useEffect, useRef, useState } from 'react'
import { useLoaderData } from 'react-router'
import { Button } from '@/components/Button'
import { PageMetadata } from '@/components/PageMetadata'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { buildPageTitle } from '@/lib/pageTitle'
import { toAbsenceList } from '@/lib/timeOff'
import { LoadingFailure } from '@/pages/backoffice/LoadingFailure'
import { PageHeading } from '@/pages/backoffice/PageHeading'
import { AbsenceForm } from '@/pages/backoffice/timeOff/AbsenceForm'
import { AbsenceList } from '@/pages/backoffice/timeOff/AbsenceList'
import { RemoveDialog } from '@/pages/backoffice/timeOff/RemoveDialog'

const noticeTexts = {
  saved: 'Ausência guardada.',
  removed: 'Ausência removida.',
}

function TimeOff({ physiotherapists, timeOff }) {
  const now = useCurrentTime()
  const [isAdding, setIsAdding] = useState(false)
  const [absenceToRemove, setAbsenceToRemove] = useState(null)
  const [notice, setNotice] = useState(null)
  const noticeRef = useRef(null)
  const addButtonRef = useRef(null)
  const focusesAddButtonRef = useRef(false)

  useEffect(() => {
    if (notice) noticeRef.current.focus()
  }, [notice])

  useEffect(() => {
    if (!isAdding && focusesAddButtonRef.current) {
      addButtonRef.current.focus()
      focusesAddButtonRef.current = false
    }
  }, [isAdding])

  const showSaved = useCallback(() => {
    setIsAdding(false)
    setNotice('saved')
  }, [])

  const showRemoved = useCallback(() => {
    setAbsenceToRemove(null)
    setNotice('removed')
  }, [])

  function startAdding() {
    setNotice(null)
    setIsAdding(true)
  }

  function cancelAdding() {
    focusesAddButtonRef.current = true
    setIsAdding(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="status" className="empty:hidden">
        {notice && (
          <p ref={noticeRef} tabIndex={-1} className="font-bold text-success">
            {noticeTexts[notice]}
          </p>
        )}
      </div>
      {isAdding ? (
        <AbsenceForm
          physiotherapists={physiotherapists.filter(({ active }) => active)}
          now={now}
          onSaved={showSaved}
          onCancel={cancelAdding}
        />
      ) : (
        <Button
          ref={addButtonRef}
          density="backoffice"
          className="min-h-12 sm:self-start sm:px-8"
          onClick={startAdding}
        >
          Adicionar ausência
        </Button>
      )}
      <AbsenceList
        absences={toAbsenceList(timeOff, physiotherapists, now)}
        onRemove={(absence) => {
          setNotice(null)
          setAbsenceToRemove(absence)
        }}
      />
      {absenceToRemove && (
        <RemoveDialog
          key={absenceToRemove.id}
          absence={absenceToRemove}
          onRemoved={showRemoved}
          onClose={() => setAbsenceToRemove(null)}
        />
      )}
    </div>
  )
}

function Content() {
  const loaded = useLoaderData()

  if (loaded.outcome === 'loaded') return <TimeOff {...loaded} />

  return (
    <div role="alert">
      <LoadingFailure message="Não foi possível carregar as ausências." />
    </div>
  )
}

export function TimeOffPage() {
  return (
    <div className="max-w-3xl text-body-ui">
      <PageMetadata title={buildPageTitle('Ausências')} />
      <PageHeading className="mb-1">Ausências</PageHeading>
      <p className="mb-4 text-ink-muted">Valem logo para a marcação online.</p>
      <Content />
    </div>
  )
}
