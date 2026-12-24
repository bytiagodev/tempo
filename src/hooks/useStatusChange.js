import { useRef, useState } from 'react'
import { useFetcher } from 'react-router'
import { storedStatus } from '@/lib/appointmentStatus'
import { appointmentStatusPath } from '@/lib/appointmentStatusAction'

function useResultSince(openId, isSaving, latestResult) {
  const [shownId, setShownId] = useState(openId)
  const [dismissedResult, setDismissedResult] = useState()

  if (openId !== shownId) {
    setShownId(openId)
    setDismissedResult(isSaving ? undefined : latestResult)
  }

  return isSaving || latestResult === dismissedResult ? undefined : latestResult
}

export function useStatusChange(openId) {
  const fetcher = useFetcher()
  const isRequestInFlightRef = useRef(false)
  const isSaving = fetcher.state !== 'idle'
  const result = useResultSince(openId, isSaving, fetcher.data)

  async function changeStatus(appointment, newStatus) {
    if (isRequestInFlightRef.current) return

    isRequestInFlightRef.current = true
    await fetcher.submit(
      {
        appointmentId: appointment.id,
        expectedStatus: storedStatus(appointment.status),
        newStatus,
      },
      {
        method: 'post',
        action: appointmentStatusPath,
        encType: 'application/json',
      },
    )
    isRequestInFlightRef.current = false
  }

  return {
    changeStatus,
    isSaving,
    savingChange: isSaving ? fetcher.json : undefined,
    result,
  }
}
