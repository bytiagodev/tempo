import { bookingWindow } from '@/lib/slots'
import { supabase } from '@/lib/supabase'

async function callIntervalFunction(functionName, range) {
  const { data, error } = await supabase.rpc(functionName, range)

  if (error) throw error
  return data
}

export async function fetchAvailability(now) {
  const { firstDay, lastDay, rangeStart, rangeEnd } = bookingWindow(now)

  const [openIntervals, busyIntervals] = await Promise.all([
    callIntervalFunction('open_intervals', {
      first_day: firstDay,
      last_day: lastDay,
    }),
    callIntervalFunction('busy_intervals', {
      range_start: rangeStart.toISOString(),
      range_end: rangeEnd.toISOString(),
    }),
  ])

  return { openIntervals, busyIntervals }
}
