import { isPatientId } from '@/lib/patientRecord'

export function createPatientRecordLoader(fetchRecord) {
  return async function loadPatientRecord({ params }) {
    if (!isPatientId(params.id)) return { outcome: 'not_found' }

    try {
      const record = await fetchRecord(params.id)

      return record ? { outcome: 'found', record } : { outcome: 'not_found' }
    } catch {
      return { outcome: 'failed' }
    }
  }
}
