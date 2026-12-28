import { supabase } from '@/lib/supabase'
import { readWorkingHoursOutcome } from '@/lib/workingHoursOutcome'

export async function saveWorkingHours({
  physiotherapistId,
  knownPeriods,
  newPeriods,
  confirmedAppointmentIds,
}) {
  try {
    const reply = await supabase.rpc('save_working_hours', {
      target_physiotherapist_id: physiotherapistId,
      known_periods: knownPeriods,
      new_periods: newPeriods,
      confirmed_appointment_ids: confirmedAppointmentIds,
    })

    return readWorkingHoursOutcome(reply, confirmedAppointmentIds)
  } catch {
    return { outcome: 'failed' }
  }
}
