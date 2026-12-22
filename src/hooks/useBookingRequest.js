import { useEffect, useRef } from 'react'
import { useBlocker, useFetcher, useNavigate } from 'react-router'
import { bookingConfirmationPath, isBookingPath } from '@/lib/bookingSteps'

export function useBookingRequest() {
  const fetcher = useFetcher()
  const navigate = useNavigate()
  const isRequestInFlightRef = useRef(false)
  const isLeavingBlockedRef = useRef(false)
  const result = fetcher.data
  const isBooked = result?.outcome === 'booked'
  const isSending = fetcher.state !== 'idle' || isBooked

  useBlocker(
    ({ nextLocation }) =>
      isLeavingBlockedRef.current && !isBookingPath(nextLocation.pathname),
  )

  useEffect(() => {
    if (fetcher.state === 'idle' && !isBooked) {
      isLeavingBlockedRef.current = false
    }
  }, [fetcher.state, result, isBooked])

  useEffect(() => {
    if (result?.outcome !== 'booked') return

    const { reference, service, physiotherapistName, appointmentStart } = result
    navigate(bookingConfirmationPath, {
      replace: true,
      state: { reference, service, physiotherapistName, appointmentStart },
    })
  }, [result, navigate])

  async function send(request) {
    if (isRequestInFlightRef.current) return

    isRequestInFlightRef.current = true
    isLeavingBlockedRef.current = true
    await fetcher.submit(request, {
      method: 'post',
      encType: 'application/json',
    })
    isRequestInFlightRef.current = false
  }

  return { send, result, isSending }
}
