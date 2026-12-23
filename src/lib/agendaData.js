import { supabase } from '@/lib/supabase'
import { lisbonDayRange, lisbonWeekday } from '@/lib/time'

async function rowsOf(query) {
  const { data, error } = await query

  if (error) throw error
  return data
}

export async function fetchAgendaRows(lisbonDay) {
  const { dayStart, dayEnd } = lisbonDayRange(lisbonDay)
  const rangeStart = dayStart.toISOString()
  const rangeEnd = dayEnd.toISOString()

  const [physiotherapistRows, appointmentRows, timeOffRows, workingHourRows] =
    await Promise.all([
      rowsOf(
        supabase
          .from('physiotherapists')
          .select('id, full_name, active')
          .order('sort_order')
          .order('id'),
      ),
      rowsOf(
        supabase
          .from('appointments')
          .select(
            'id, starts_at, ends_at, status, physiotherapist_id, patients(full_name), services(name)',
          )
          .gte('starts_at', rangeStart)
          .lt('starts_at', rangeEnd)
          .order('starts_at')
          .order('id'),
      ),
      rowsOf(
        supabase
          .from('time_off')
          .select('physiotherapist_id, starts_at, ends_at, reason')
          .lt('starts_at', rangeEnd)
          .gt('ends_at', rangeStart),
      ),
      rowsOf(
        supabase
          .from('working_hours')
          .select('physiotherapist_id, starts_at, ends_at')
          .eq('weekday', lisbonWeekday(lisbonDay)),
      ),
    ])

  return {
    physiotherapistRows,
    appointmentRows,
    timeOffRows,
    workingHourRows,
  }
}
