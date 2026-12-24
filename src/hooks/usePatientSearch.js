import { useEffect, useRef, useState } from 'react'
import { useFetcher } from 'react-router'
import { isSearchable } from '@/lib/deskBooking'
import { patientSearchPath } from '@/lib/deskBookingAction'

const typingPauseMilliseconds = 250

export function usePatientSearch() {
  const fetcher = useFetcher()
  const [text, setText] = useState('')
  const timeoutRef = useRef()
  const answer = fetcher.data?.searchText === text ? fetcher.data : undefined

  useEffect(() => () => clearTimeout(timeoutRef.current), [])

  function search(searchText) {
    fetcher.submit(
      { searchText },
      {
        method: 'post',
        action: patientSearchPath,
        encType: 'application/json',
      },
    )
  }

  function changeText(newText) {
    setText(newText)
    clearTimeout(timeoutRef.current)
    if (!isSearchable(newText)) return

    timeoutRef.current = setTimeout(
      () => search(newText),
      typingPauseMilliseconds,
    )
  }

  return {
    text,
    changeText,
    retry: () => search(text),
    isWaiting: isSearchable(text) && !answer,
    isRetrying: fetcher.state !== 'idle',
    patients: isSearchable(text) ? answer?.patients : undefined,
    hasFailed: isSearchable(text) && answer?.outcome === 'failed',
  }
}
