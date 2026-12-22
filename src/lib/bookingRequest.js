import { toRequestedPhysiotherapistId } from '@/lib/physiotherapistChoice'
import { supabase } from '@/lib/supabase'

const reportedOutcomes = [
  'slot_unavailable',
  'physiotherapist_unavailable',
  'service_unavailable',
  'too_many_bookings',
]

export async function bookAppointment({
  service,
  physiotherapistId,
  appointmentStart,
  fullName,
  phone,
  honeypot,
}) {
  const { data: appointment, error } = await supabase
    .rpc('book_with_physiotherapist', {
      requested_service_id: service.id,
      requested_physiotherapist_id:
        toRequestedPhysiotherapistId(physiotherapistId),
      appointment_start: appointmentStart,
      patient_full_name: fullName,
      patient_phone: phone,
      honeypot,
    })
    .single()
  const attempt = { service, physiotherapistId, appointmentStart }

  if (!error) {
    return {
      ...attempt,
      outcome: 'booked',
      reference: appointment.reference,
      physiotherapistName: appointment.physiotherapist_name,
    }
  }

  const outcome = reportedOutcomes.includes(error.message)
    ? error.message
    : 'failed'

  return { ...attempt, outcome }
}
