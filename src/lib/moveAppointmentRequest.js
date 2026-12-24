import {
  asksForTheAppointmentAgain,
  readMoveOutcome,
} from '@/lib/moveAppointmentOutcome'
import { toRequestedPhysiotherapistId } from '@/lib/physiotherapistChoice'
import { supabase } from '@/lib/supabase'

const malformedIdCode = '22P02'

function toAppointment(row) {
  return {
    id: row.id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    durationMinutes:
      (Date.parse(row.ends_at) - Date.parse(row.starts_at)) / 60000,
    status: row.status,
    physiotherapistId: row.physiotherapist_id,
    physiotherapistName: row.physiotherapists.full_name,
    patientName: row.patients.full_name,
    patientPhone: row.patients.phone,
    serviceName: row.services.name,
  }
}

export async function fetchAppointment(appointmentId) {
  if (!appointmentId) return null

  const { data, error } = await supabase
    .from('appointments')
    .select(
      'id, starts_at, ends_at, status, physiotherapist_id, physiotherapists(full_name), patients(full_name, phone), services(name)',
    )
    .eq('id', appointmentId)
    .maybeSingle()

  if (error?.code === malformedIdCode) return null
  if (error) throw error
  return data && toAppointment(data)
}

export async function moveAppointment({
  appointmentId,
  expectedStart,
  expectedPhysiotherapistId,
  appointmentStart,
  physiotherapistId,
}) {
  try {
    const { data: newPhysiotherapistId, error } = await supabase.rpc(
      'move_appointment',
      {
        target_appointment_id: appointmentId,
        expected_start: expectedStart,
        expected_physiotherapist_id: expectedPhysiotherapistId,
        new_start: appointmentStart,
        requested_physiotherapist_id:
          toRequestedPhysiotherapistId(physiotherapistId),
      },
    )
    const outcome = readMoveOutcome(error)

    if (outcome === 'moved') {
      return {
        outcome,
        appointmentId,
        physiotherapistId: newPhysiotherapistId,
        appointmentStart,
      }
    }
    if (asksForTheAppointmentAgain(outcome)) {
      return { outcome, appointment: await fetchAppointment(appointmentId) }
    }

    return { outcome }
  } catch {
    return { outcome: 'failed' }
  }
}
