import { readStatusChangeOutcome } from '@/lib/appointmentStatusOutcome'
import { supabase } from '@/lib/supabase'

export async function changeAppointmentStatus({
  appointmentId,
  expectedStatus,
  newStatus,
}) {
  try {
    const { error } = await supabase.rpc('change_appointment_status', {
      target_appointment_id: appointmentId,
      expected_status: expectedStatus,
      new_status: newStatus,
    })

    return readStatusChangeOutcome(error)
  } catch {
    return 'failed'
  }
}
