import { isAccessError } from '@/lib/accessErrors'
import { fetchAvailabilityOfDays } from '@/lib/availabilityData'
import { readDeskBookingOutcome } from '@/lib/deskBookingOutcome'
import { toRequestedPhysiotherapistId } from '@/lib/physiotherapistChoice'
import { fetchDeskServices } from '@/lib/servicesData'
import { supabase } from '@/lib/supabase'

export async function fetchDeskBookingRows(firstDay, lastDay) {
  const [services, availability] = await Promise.all([
    fetchDeskServices(),
    fetchAvailabilityOfDays(firstDay, lastDay),
  ])

  return { services, ...availability }
}

export async function searchPatients(searchText) {
  try {
    const { data, error } = await supabase.rpc('search_patients', {
      search_text: searchText,
    })
    if (!error) return { outcome: 'patients_found', patients: data }

    return { outcome: isAccessError(error) ? 'access_refused' : 'failed' }
  } catch {
    return { outcome: 'failed' }
  }
}

async function readPatient(patientId) {
  const { data, error } = await supabase
    .from('patients')
    .select('id, full_name, phone')
    .eq('id', patientId)
    .single()

  if (error) throw error
  return data
}

export async function bookFromDesk({
  serviceId,
  physiotherapistId,
  appointmentStart,
  patient,
}) {
  try {
    const { data: appointment, error } = await supabase
      .rpc('book_from_desk', {
        requested_service_id: serviceId,
        requested_physiotherapist_id:
          toRequestedPhysiotherapistId(physiotherapistId),
        appointment_start: appointmentStart,
        existing_patient_id: patient.id ?? null,
        new_patient_full_name: patient.fullName ?? null,
        new_patient_phone: patient.phone ?? null,
        new_patient_email: patient.email ?? null,
      })
      .single()
    const outcome = readDeskBookingOutcome(error)

    if (outcome === 'booked') {
      return {
        outcome,
        appointmentId: appointment.appointment_id,
        physiotherapistId: appointment.physiotherapist_id,
        appointmentStart,
      }
    }
    if (outcome === 'patient_exists') {
      return { outcome, patient: await readPatient(error.details) }
    }

    return { outcome }
  } catch {
    return { outcome: 'failed' }
  }
}
