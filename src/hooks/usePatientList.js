import { useEffect, useRef, useState } from 'react'
import {
  useFetcher,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router'
import {
  answersRequest,
  patientListAddress,
  patientListRequestPath,
  readPatientListAddress,
  toSearchText,
} from '@/lib/patientList'

const typingPauseMilliseconds = 250

export function usePatientList(memory) {
  const { key: historyEntryKey } = useLocation()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const fetcher = useFetcher()
  const [remembered] = useState(() => memory.recall(historyEntryKey))
  const [typedText, setTypedText] = useState(remembered?.typedText ?? '')
  const [searchText, setSearchText] = useState(() => toSearchText(typedText))
  const address = readPatientListAddress(searchParams)
  const { filter, sort, page } = address
  const addressRef = useRef(address)
  const timeoutRef = useRef()
  const answer = fetcher.data ?? remembered?.answer
  const request = { searchText, filter, sort, page }
  const isCurrent = answersRequest(answer, request)
  const answeredPage = isCurrent ? answer.page : undefined
  const { submit } = fetcher

  function ask(asked) {
    submit(asked, {
      method: 'post',
      action: patientListRequestPath,
      encType: 'application/json',
    })
  }

  useEffect(() => {
    addressRef.current = address
  })

  useEffect(() => () => clearTimeout(timeoutRef.current), [])

  useEffect(() => {
    submit(
      { searchText, filter, sort, page },
      {
        method: 'post',
        action: patientListRequestPath,
        encType: 'application/json',
      },
    )
  }, [submit, searchText, filter, sort, page])

  useEffect(() => {
    memory.remember(historyEntryKey, { typedText, answer })
  }, [memory, historyEntryKey, typedText, answer])

  useEffect(() => {
    if (answeredPage === undefined || answeredPage === page) return

    navigate(patientListAddress({ filter, sort, page: answeredPage }), {
      replace: true,
      preventScrollReset: true,
    })
  }, [answeredPage, filter, sort, page, navigate])

  function search(nextSearchText) {
    clearTimeout(timeoutRef.current)
    if (nextSearchText === searchText) return

    setSearchText(nextSearchText)

    if (addressRef.current.page > 1) {
      navigate(patientListAddress({ ...addressRef.current, page: 1 }), {
        replace: true,
        preventScrollReset: true,
      })
    }
  }

  function changeText(newText) {
    const nextSearchText = toSearchText(newText)
    setTypedText(newText)
    clearTimeout(timeoutRef.current)

    if (!nextSearchText) {
      search(nextSearchText)
      return
    }

    timeoutRef.current = setTimeout(
      () => search(nextSearchText),
      typingPauseMilliseconds,
    )
  }

  return {
    address,
    request,
    typedText,
    changeText,
    searchNow: () => search(toSearchText(typedText)),
    retry: () => ask(request),
    answer,
    isCurrent,
    isRetrying: fetcher.state !== 'idle',
  }
}
