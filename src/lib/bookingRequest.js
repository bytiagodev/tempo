import { supabase } from '@/lib/supabase'

const reportedOutcomes = [
  'slot_unavailable',
  'service_unavailable',
  'too_many_bookings',
]

export async function bookAppointment({
  service,
  appointmentStart,
  fullName,
  phone,
  honeypot,
}) {
  const { data: reference, error } = await supabase.rpc('book_appointment', {
    requested_service_id: service.id,
    appointment_start: appointmentStart,
    patient_full_name: fullName,
    patient_phone: phone,
    honeypot,
  })
  const attempt = { service, appointmentStart }

  if (!error) return { ...attempt, outcome: 'booked', reference }

  const outcome = reportedOutcomes.includes(error.message)
    ? error.message
    : 'failed'

  return { ...attempt, outcome }
}
