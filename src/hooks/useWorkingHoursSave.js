import { useEffect, useRef, useState } from 'react'
import { useBlocker, useFetcher } from 'react-router'
import { signInPath } from '@/lib/returnAddress'
import { signOutPath } from '@/lib/signOutAction'
import { toPeriodRows } from '@/lib/workingHours'
import { workingHoursSavePath } from '@/lib/workingHoursAction'

const pathsNeverHeldBack = [signInPath, signOutPath]

function warnedAppointmentIds(result) {
  return result?.outcome === 'affected'
    ? result.appointments.map(({ id }) => id)
    : []
}

export function useWorkingHoursSave({ physiotherapistId, openedWeek }) {
  const fetcher = useFetcher()
  const knownRef = useRef(toPeriodRows(openedWeek))
  const sentRef = useRef()
  const [dismissedResult, setDismissedResult] = useState()
  const result = fetcher.data
  const isSending = fetcher.state !== 'idle'
  const shownResult =
    isSending || result === dismissedResult ? undefined : result

  useEffect(() => {
    if (result?.outcome === 'saved') knownRef.current = sentRef.current
  }, [result])

  useBlocker(
    ({ currentLocation, nextLocation }) =>
      isSending &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search) &&
      !pathsNeverHeldBack.includes(nextLocation.pathname),
  )

  function send(week) {
    if (isSending) return

    sentRef.current = toPeriodRows(week)
    fetcher.submit(
      {
        physiotherapistId,
        knownPeriods: knownRef.current,
        newPeriods: sentRef.current,
        confirmedAppointmentIds: warnedAppointmentIds(shownResult),
      },
      {
        method: 'post',
        action: workingHoursSavePath,
        encType: 'application/json',
      },
    )
  }

  return {
    send,
    isSending,
    result: shownResult,
    dismissResult: () => setDismissedResult(result),
  }
}
