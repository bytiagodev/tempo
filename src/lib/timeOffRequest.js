import { supabase } from '@/lib/supabase'
import {
  readAddTimeOffOutcome,
  readRemoveTimeOffOutcome,
} from '@/lib/timeOffOutcome'

export async function addTimeOff({
  timeOffId,
  physiotherapistId,
  firstDay,
  lastDay,
  startTime,
  endTime,
  reason,
  confirmedAppointmentIds,
}) {
  try {
    const reply = await supabase.rpc('add_time_off', {
      new_time_off_id: timeOffId,
      target_physiotherapist_id: physiotherapistId,
      first_day: firstDay,
      last_day: lastDay,
      start_time: startTime,
      end_time: endTime,
      absence_reason: reason,
      confirmed_appointment_ids: confirmedAppointmentIds,
    })

    return readAddTimeOffOutcome(reply, confirmedAppointmentIds)
  } catch {
    return { outcome: 'failed' }
  }
}

export async function removeTimeOff({ timeOffId }) {
  try {
    return readRemoveTimeOffOutcome(
      await supabase.rpc('remove_time_off', { target_time_off_id: timeOffId }),
    )
  } catch {
    return { outcome: 'failed' }
  }
}
