import { isPatientId } from '@/lib/patientRecord'

function createPatientLoader(fetchFound, name) {
  return async function loadPatient({ params }) {
    if (!isPatientId(params.id)) return { outcome: 'not_found' }

    try {
      const found = await fetchFound(params.id)

      return found
        ? { outcome: 'found', [name]: found }
        : { outcome: 'not_found' }
    } catch {
      return { outcome: 'failed' }
    }
  }
}

export function createPatientRecordLoader(fetchRecord) {
  return createPatientLoader(fetchRecord, 'record')
}

export function createPatientDetailsLoader(fetchDetails) {
  return createPatientLoader(fetchDetails, 'patient')
}
