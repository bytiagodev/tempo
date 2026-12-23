import { useLayoutEffect, useRef } from 'react'
import { Button } from '@/components/Button'
import { useCurrentTime } from '@/hooks/useCurrentTime'
import { availableStatusChanges } from '@/lib/appointmentStatus'
import { formatLisbonTime } from '@/lib/time'
import { AppointmentStatus } from '@/pages/backoffice/AppointmentStatus'
import { StatusChangeMessage } from '@/pages/backoffice/agenda/StatusChangeMessage'

const recordHintId = 'registar-consulta'

const changeButtons = {
  concluida: { label: 'Concluída', describedBy: recordHintId },
  faltou: {
    label: 'Faltou',
    variant: 'secondary',
    describedBy: recordHintId,
  },
  confirmada: { label: 'Repor como confirmada', variant: 'secondary' },
}

function RecordHint({ appointment, changes }) {
  if (changes.includes('confirmada')) return null

  return (
    <p id={recordHintId} className="text-small">
      {changes.length > 0
        ? 'Registar como'
        : `Pode registar a consulta a partir das ${formatLisbonTime(appointment.startsAt)}.`}
    </p>
  )
}

function ChangeButton({ newStatus, statusChange, onChange }) {
  const { label, variant, describedBy } = changeButtons[newStatus]
  const { isSaving, savingChange } = statusChange

  return (
    <Button
      density="backoffice"
      variant={variant}
      loading={isSaving && savingChange?.newStatus === newStatus}
      loadingLabel="A guardar"
      aria-describedby={describedBy}
      aria-disabled={isSaving || undefined}
      onClick={onChange}
      className="flex-1 whitespace-nowrap"
    >
      {label}
    </Button>
  )
}

function useKeepFocusInside(ref, status) {
  useLayoutEffect(() => {
    const focusWasLost = document.activeElement === document.body

    if (focusWasLost) ref.current.focus()
  }, [ref, status])
}

export function StatusActions({ appointment, statusChange }) {
  const groupRef = useRef(null)
  const currentTime = useCurrentTime()
  const changes = availableStatusChanges(appointment, currentTime)
  const { result, changeStatus } = statusChange
  const ownResult =
    result?.appointmentId === appointment.id ? result : undefined
  useKeepFocusInside(groupRef, appointment.status)

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label="Estado da consulta"
      tabIndex={-1}
      className="flex flex-col gap-3"
    >
      <p>
        <AppointmentStatus status={appointment.status} />
      </p>
      <StatusChangeMessage result={ownResult} />
      <div className="flex flex-col gap-2">
        <RecordHint appointment={appointment} changes={changes} />
        {changes.length > 0 && (
          <div className="flex gap-2">
            {changes.map((newStatus) => (
              <ChangeButton
                key={newStatus}
                newStatus={newStatus}
                statusChange={statusChange}
                onChange={() => changeStatus(appointment, newStatus)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
