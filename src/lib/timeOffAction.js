import { replyWithStatus } from '@/lib/replyWithStatus'

export const addTimeOffPath = '/gestao/consulta/guardar-ausencia'
export const removeTimeOffPath = '/gestao/consulta/remover-ausencia'

export function createTimeOffAction(changeTimeOff) {
  return async function timeOffAction({ request }) {
    return replyWithStatus(await changeTimeOff(await request.json()))
  }
}
