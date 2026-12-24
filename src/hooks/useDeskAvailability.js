import { useCallback, useState } from 'react'
import { useFetcher } from 'react-router'
import { dayParameter } from '@/lib/agendaAddress'
import { deskTimesPath } from '@/lib/deskBookingLoader'

function readStatus(loaded, lisbonDay, fetcherState) {
  if (loaded.lisbonDay === lisbonDay && loaded.rows) return 'ready'

  return fetcherState === 'idle' ? 'failed' : 'loading'
}

export function useDeskAvailability(firstLoaded) {
  const { load, data, state } = useFetcher()
  const [lisbonDay, setLisbonDay] = useState(firstLoaded.lisbonDay)
  const loaded = data ?? firstLoaded
  const [latestRows, setLatestRows] = useState(firstLoaded.rows)

  if (loaded.rows && loaded.rows !== latestRows) setLatestRows(loaded.rows)

  const loadDay = useCallback(
    (day) => load(`${deskTimesPath}?${dayParameter}=${day}`),
    [load],
  )
  const reload = useCallback(() => loadDay(lisbonDay), [loadDay, lisbonDay])

  function chooseDay(day) {
    setLisbonDay(day)
    loadDay(day)
  }

  return {
    lisbonDay,
    lastLoadedDay: loaded.lastLoadedDay,
    rows: latestRows,
    status: readStatus(loaded, lisbonDay, state),
    isLoading: state !== 'idle',
    chooseDay,
    reload,
  }
}
