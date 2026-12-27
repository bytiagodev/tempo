import { useEffect, useRef, useState } from 'react'
import { useBlocker, useFetcher, useLocation, useNavigate } from 'react-router'
import { patientRecordPath } from '@/lib/patientList'
import { patientSavePath } from '@/lib/patientSaveAction'
import { signInPath } from '@/lib/returnAddress'
import { savedPatientNotice } from '@/lib/savedPatientNotice'
import { signOutPath } from '@/lib/signOutAction'

const pathsNeverHeldBack = [signInPath, signOutPath]

function useOpenSavedPatient({ result, isNew, hasSavedRef }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const openedFromList = state?.openedFromList
  const openedFromRecord = state?.openedFromRecord

  useEffect(() => {
    if (result?.outcome !== 'saved') return

    const { patientId } = result
    hasSavedRef.current = true
    savedPatientNotice.announce(patientId, isNew ? 'created' : 'updated')

    if (openedFromRecord) {
      navigate(-1)
      return
    }
    navigate(patientRecordPath(patientId), {
      replace: true,
      state: { openedFromList },
    })
  }, [result, isNew, hasSavedRef, openedFromList, openedFromRecord, navigate])
}

export function usePatientSave({
  patientId,
  openedDetails,
  onChangedMeanwhile,
}) {
  const fetcher = useFetcher()
  const [newPatientId] = useState(() => crypto.randomUUID())
  const isNew = !patientId
  const baseRef = useRef(openedDetails)
  const unansweredRef = useRef([])
  const sentRef = useRef()
  const isInFlightRef = useRef(false)
  const hasSavedRef = useRef(false)
  const handledResultRef = useRef()
  const [dismissedResult, setDismissedResult] = useState()
  const [wasChanged, setWasChanged] = useState(false)
  const result = fetcher.data
  const isSaved = result?.outcome === 'saved'
  const isSending = fetcher.state !== 'idle' || isSaved

  if (result?.outcome === 'patient_changed' && !wasChanged) setWasChanged(true)

  useOpenSavedPatient({ result, isNew, hasSavedRef })

  useEffect(() => {
    if (!result || handledResultRef.current === result) return

    handledResultRef.current = result
    if (result.outcome === 'failed') {
      unansweredRef.current = [...unansweredRef.current, sentRef.current]
      return
    }
    if (result.outcome !== 'patient_changed') return

    const base = baseRef.current ?? unansweredRef.current.at(-1)
    baseRef.current = result.current
    unansweredRef.current = []
    onChangedMeanwhile({ base, current: result.current })
  }, [result, onChangedMeanwhile])

  useBlocker(
    ({ currentLocation, nextLocation }) =>
      isInFlightRef.current &&
      !hasSavedRef.current &&
      currentLocation.pathname !== nextLocation.pathname &&
      !pathsNeverHeldBack.includes(nextLocation.pathname),
  )

  async function send(details) {
    if (isInFlightRef.current || isSaved) return

    isInFlightRef.current = true
    sentRef.current = details
    const base = baseRef.current
    await fetcher.submit(
      {
        isNew,
        patientId: patientId ?? newPatientId,
        knownDetails: base
          ? [base, ...unansweredRef.current]
          : unansweredRef.current,
        details,
      },
      { method: 'post', action: patientSavePath, encType: 'application/json' },
    )
    isInFlightRef.current = false
  }

  return {
    send,
    isSending,
    wasChanged,
    refusal: isSending || result === dismissedResult ? undefined : result,
    dismissRefusal: () => setDismissedResult(result),
  }
}
