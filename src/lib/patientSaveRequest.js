import { fetchPatientDetails } from '@/lib/patientRecordData'
import { readPatientSaveOutcome } from '@/lib/patientSaveOutcome'
import { supabase } from '@/lib/supabase'

function toStoredNames(details) {
  return {
    full_name: details.fullName,
    phone: details.phone,
    email: details.email,
    nif: details.nif,
    internal_note: details.internalNote,
  }
}

async function readChangedPatient(patientId) {
  try {
    const current = await fetchPatientDetails(patientId)

    return current
      ? { outcome: 'patient_changed', current }
      : { outcome: 'patient_not_found' }
  } catch {
    return { outcome: 'unread_change' }
  }
}

export async function savePatient({ isNew, patientId, knownDetails, details }) {
  const idArgument = isNew ? 'new_patient_id' : 'target_patient_id'

  try {
    const { error } = await supabase.rpc(
      isNew ? 'create_patient' : 'update_patient',
      {
        [idArgument]: patientId,
        known_details: knownDetails.map(toStoredNames),
        new_full_name: details.fullName,
        new_phone: details.phone,
        new_email: details.email,
        new_nif: details.nif,
        new_internal_note: details.internalNote,
      },
    )
    const outcome = readPatientSaveOutcome(error)

    if (outcome === 'saved') return { outcome, patientId }
    if (outcome === 'patient_exists') {
      return { outcome, otherPatientId: error.details }
    }
    if (outcome === 'patient_changed') return readChangedPatient(patientId)

    return { outcome }
  } catch {
    return { outcome: 'failed' }
  }
}
