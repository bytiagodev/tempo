import { useEffect, useRef } from 'react'
import { useFetcher, useNavigate } from 'react-router'
import { bookingConfirmationPath } from '@/lib/bookingSteps'

export function useBookingRequest() {
  const fetcher = useFetcher()
  const navigate = useNavigate()
  const isRequestInFlightRef = useRef(false)
  const result = fetcher.data
  const isBooked = result?.outcome === 'booked'

  useEffect(() => {
    if (result?.outcome !== 'booked') return

    const { reference, service, appointmentStart } = result
    navigate(bookingConfirmationPath, {
      replace: true,
      state: { reference, service, appointmentStart },
    })
  }, [result, navigate])

  async function send(request) {
    if (isRequestInFlightRef.current) return

    isRequestInFlightRef.current = true
    await fetcher.submit(request, {
      method: 'post',
      encType: 'application/json',
    })
    isRequestInFlightRef.current = false
  }

  return { send, result, isSending: fetcher.state !== 'idle' || isBooked }
}
