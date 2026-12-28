import { useEffect, useRef } from 'react'
import { useWarnedSave } from '@/hooks/useWarnedSave'
import { toPeriodRows } from '@/lib/workingHours'
import { workingHoursSavePath } from '@/lib/workingHoursAction'

export function useWorkingHoursSave({ physiotherapistId, openedWeek }) {
  const save = useWarnedSave(workingHoursSavePath)
  const knownRef = useRef(toPeriodRows(openedWeek))
  const sentRef = useRef()
  const { latestResult, isSending } = save

  useEffect(() => {
    if (latestResult?.outcome === 'saved') knownRef.current = sentRef.current
  }, [latestResult])

  function send(week) {
    if (isSending) return

    sentRef.current = toPeriodRows(week)
    save.send({
      physiotherapistId,
      knownPeriods: knownRef.current,
      newPeriods: sentRef.current,
    })
  }

  return {
    send,
    isSending,
    result: save.result,
    dismissResult: save.dismissResult,
  }
}
