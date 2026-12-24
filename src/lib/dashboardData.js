import { todayRange } from '@/lib/dashboard'
import { supabase } from '@/lib/supabase'

const appointmentColumns =
  'id, starts_at, ends_at, status, physiotherapist_id, patients(full_name), services(name), physiotherapists(full_name)'

async function fetchTodayRows(now) {
  const { rangeStart, rangeEnd } = todayRange(now)
  const { data, error } = await supabase
    .from('appointments')
    .select(appointmentColumns)
    .gte('starts_at', rangeStart)
    .lt('starts_at', rangeEnd)
    .order('starts_at')

  if (error) throw error
  return data
}

async function fetchUpcomingRows(now) {
  const { data, error } = await supabase
    .from('appointments')
    .select(appointmentColumns)
    .eq('status', 'confirmada')
    .gte('starts_at', now.toISOString())
    .order('starts_at')
    .limit(1)

  if (error) throw error
  return data
}

async function fetchPhysiotherapistRows() {
  const { data, error } = await supabase
    .from('physiotherapists')
    .select('id, active')

  if (error) throw error
  return data
}

export async function fetchDashboardRows(now) {
  const [todayRows, upcomingRows, physiotherapistRows] = await Promise.all([
    fetchTodayRows(now),
    fetchUpcomingRows(now),
    fetchPhysiotherapistRows(),
  ])

  return { now, todayRows, upcomingRows, physiotherapistRows }
}
