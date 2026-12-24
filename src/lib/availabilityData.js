import { fetchActivePhysiotherapists } from '@/lib/physiotherapistsData'
import { bookingWindow } from '@/lib/slots'
import { supabase } from '@/lib/supabase'
import { lisbonDayRange } from '@/lib/time'

async function callIntervalFunction(functionName, range) {
  const { data, error } = await supabase.rpc(functionName, range)

  if (error) throw error
  return data
}

export async function fetchAvailabilityOfDays(firstDay, lastDay) {
  const [physiotherapists, openIntervals, busyIntervals] = await Promise.all([
    fetchActivePhysiotherapists(),
    callIntervalFunction('physiotherapist_open_intervals', {
      first_day: firstDay,
      last_day: lastDay,
    }),
    callIntervalFunction('physiotherapist_busy_intervals', {
      range_start: lisbonDayRange(firstDay).dayStart.toISOString(),
      range_end: lisbonDayRange(lastDay).dayEnd.toISOString(),
    }),
  ])

  return { physiotherapists, openIntervals, busyIntervals }
}

export function fetchAvailability(now) {
  const { firstDay, lastDay } = bookingWindow(now)

  return fetchAvailabilityOfDays(firstDay, lastDay)
}
