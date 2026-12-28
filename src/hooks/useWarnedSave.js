import { useState } from 'react'
import { useFetcher } from 'react-router'
import { useHeldNavigation } from '@/hooks/useHeldNavigation'

function warnedAppointmentIds(result) {
  return result?.outcome === 'affected'
    ? result.appointments.map(({ id }) => id)
    : []
}

export function useWarnedSave(savePath) {
  const fetcher = useFetcher()
  const [dismissedResult, setDismissedResult] = useState()
  const result = fetcher.data
  const isSending = fetcher.state !== 'idle'
  const shownResult =
    isSending || result === dismissedResult ? undefined : result

  useHeldNavigation(isSending)

  function send(details) {
    fetcher.submit(
      {
        ...details,
        confirmedAppointmentIds: warnedAppointmentIds(shownResult),
      },
      { method: 'post', action: savePath, encType: 'application/json' },
    )
  }

  return {
    send,
    isSending,
    latestResult: result,
    result: shownResult,
    dismissResult: () => setDismissedResult(result),
  }
}
