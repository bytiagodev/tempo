import { useEffect, useRef, useState } from 'react'
import { useBlocker, useFetcher, useLocation, useNavigate } from 'react-router'
import { agendaPath } from '@/lib/agendaAddress'
import { deskBookingPath } from '@/lib/deskBookingAction'
import { asksForFreshTimes } from '@/lib/deskBookingOutcome'
import { lisbonDayOf } from '@/lib/time'

function useOpenBookedAppointment(result) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const shownPhysiotherapistId = state?.agenda?.physiotherapistId

  useEffect(() => {
    if (result?.outcome !== 'booked') return

    const { appointmentId, physiotherapistId, appointmentStart } = result
    navigate(
      agendaPath({
        lisbonDay: lisbonDayOf(appointmentStart),
        physiotherapistId:
          shownPhysiotherapistId === physiotherapistId
            ? physiotherapistId
            : undefined,
        appointmentId,
      }),
      { replace: true, state: { justBooked: appointmentId } },
    )
  }, [result, navigate, shownPhysiotherapistId])
}

function useReloadAfterRefusal(result, reloadTimes) {
  const handledResultRef = useRef()

  useEffect(() => {
    if (!result || handledResultRef.current === result) return

    handledResultRef.current = result
    if (asksForFreshTimes(result.outcome)) reloadTimes()
  }, [result, reloadTimes])
}

export function useDeskBookingRequest(reloadTimes) {
  const fetcher = useFetcher()
  const isRequestInFlightRef = useRef(false)
  const [dismissedResult, setDismissedResult] = useState()
  const result = fetcher.data
  const isBooked = result?.outcome === 'booked'
  const isSending = fetcher.state !== 'idle' || isBooked

  useOpenBookedAppointment(result)
  useReloadAfterRefusal(result, reloadTimes)

  useBlocker(
    ({ currentLocation, nextLocation }) =>
      isRequestInFlightRef.current &&
      currentLocation.pathname !== nextLocation.pathname &&
      !nextLocation.state?.justBooked,
  )

  async function send(request) {
    if (isRequestInFlightRef.current || isBooked) return

    isRequestInFlightRef.current = true
    await fetcher.submit(request, {
      method: 'post',
      action: deskBookingPath,
      encType: 'application/json',
    })
    isRequestInFlightRef.current = false
  }

  return {
    send,
    isSending,
    refusal: isSending || result === dismissedResult ? undefined : result,
    dismissRefusal: () => setDismissedResult(result),
  }
}
