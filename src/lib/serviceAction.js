import { replyWithStatus } from '@/lib/replyWithStatus'

export const serviceSavePath = '/gestao/consulta/guardar-servico'

export function createServiceSaveAction(saveService) {
  return async function serviceSaveAction({ request }) {
    return replyWithStatus(await saveService(await request.json()))
  }
}
