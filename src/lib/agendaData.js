import { supabase } from '@/lib/supabase'
import { lisbonDayRange, lisbonWeekday } from '@/lib/time'

async function rowsOf(query) {
  const { data, error } = await query

  if (error) throw error
  return data
}

function workingHoursQuery(firstDay, lastDay) {
  const query = supabase
    .from('working_hours')
    .select('physiotherapist_id, weekday, starts_at, ends_at')

  return firstDay === lastDay
    ? query.eq('weekday', lisbonWeekday(firstDay))
    : query
}

export async function fetchAgendaRows(firstDay, lastDay = firstDay) {
  const rangeStart = lisbonDayRange(firstDay).dayStart.toISOString()
  const rangeEnd = lisbonDayRange(lastDay).dayEnd.toISOString()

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
            'id, reference, starts_at, ends_at, status, source, physiotherapist_id, patient_id, patients(full_name, phone, email), services(name)',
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
      rowsOf(workingHoursQuery(firstDay, lastDay)),
    ])

  return {
    physiotherapistRows,
    appointmentRows,
    timeOffRows,
    workingHourRows,
  }
}
