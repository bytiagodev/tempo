import { useState } from 'react'
import { useBlocker, useFetcher } from 'react-router'
import { signInPath } from '@/lib/returnAddress'
import { signOutPath } from '@/lib/signOutAction'

const pathsNeverHeldBack = [signInPath, signOutPath]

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

  useBlocker(
    ({ currentLocation, nextLocation }) =>
      isSending &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search) &&
      !pathsNeverHeldBack.includes(nextLocation.pathname),
  )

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
