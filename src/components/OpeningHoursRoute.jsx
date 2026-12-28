import { useEffect } from 'react'
import { Outlet, useFetcher, useLocation } from 'react-router'
import { OpeningHoursContext } from '@/hooks/useOpeningHours'
import { openingHoursLoading } from '@/lib/openingHours'
import { openingHoursPath } from '@/lib/openingHoursLoader'

export function OpeningHoursRoute() {
  const { pathname } = useLocation()
  const { load, data, state } = useFetcher()

  useEffect(() => {
    load(openingHoursPath)
  }, [load, pathname])

  const openingHours = state === 'idle' && data ? data : openingHoursLoading

  return (
    <OpeningHoursContext value={openingHours}>
      <Outlet />
    </OpeningHoursContext>
  )
}
