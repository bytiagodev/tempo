import { useEffect, useRef, useState } from 'react'
import { useBlocker, useFetcher, useLocation, useNavigate } from 'react-router'
import { agendaPath } from '@/lib/agendaAddress'
import { moveAppointmentPath } from '@/lib/moveAppointmentAction'
import { asksForFreshTimes } from '@/lib/moveAppointmentOutcome'
import { lisbonDayOf } from '@/lib/time'

function useOpenMovedAppointment(result) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const shownPhysiotherapistId = state?.agenda?.physiotherapistId

  useEffect(() => {
    if (result?.outcome !== 'moved') return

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
      { replace: true, state: { justMoved: appointmentId } },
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

function useLatestAppointment(loadedAppointment, result) {
  const [appointment, setAppointment] = useState(loadedAppointment)
  const [readResult, setReadResult] = useState()

  if (result !== readResult) {
    setReadResult(result)
    if (result?.appointment !== undefined) setAppointment(result.appointment)
  }

  return appointment
}

export function useMoveRequest(loadedAppointment, reloadTimes) {
  const fetcher = useFetcher()
  const isRequestInFlightRef = useRef(false)
  const [dismissedResult, setDismissedResult] = useState()
  const result = fetcher.data
  const appointment = useLatestAppointment(loadedAppointment, result)
  const isMoved = result?.outcome === 'moved'
  const isSending = fetcher.state !== 'idle' || isMoved

  useOpenMovedAppointment(result)
  useReloadAfterRefusal(result, reloadTimes)

  useBlocker(
    ({ currentLocation, nextLocation }) =>
      isRequestInFlightRef.current &&
      currentLocation.pathname !== nextLocation.pathname &&
      !nextLocation.state?.justMoved,
  )

  async function send(request) {
    if (isRequestInFlightRef.current || isMoved) return

    isRequestInFlightRef.current = true
    await fetcher.submit(request, {
      method: 'post',
      action: moveAppointmentPath,
      encType: 'application/json',
    })
    isRequestInFlightRef.current = false
  }

  return {
    appointment,
    send,
    isSending,
    refusal: isSending || result === dismissedResult ? undefined : result,
    dismissRefusal: () => setDismissedResult(result),
  }
}
