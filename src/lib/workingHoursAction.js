import { replyWithStatus } from '@/lib/replyWithStatus'

export const workingHoursSavePath = '/gestao/consulta/guardar-horario'

export function createWorkingHoursSaveAction(saveWorkingHours) {
  return async function workingHoursSaveAction({ request }) {
    return replyWithStatus(await saveWorkingHours(await request.json()))
  }
}
