import { replyWithStatus } from '@/lib/replyWithStatus'

export const patientSavePath = '/gestao/consulta/guardar-paciente'

export function createPatientSaveAction(savePatient) {
  return async function patientSaveAction({ request }) {
    return replyWithStatus(await savePatient(await request.json()))
  }
}
