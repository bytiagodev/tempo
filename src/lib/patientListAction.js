import { replyWithStatus } from '@/lib/replyWithStatus'

export function createPatientListAction(fetchPatientPage) {
  return async function patientListAction({ request }) {
    const asked = await request.json()

    return replyWithStatus({
      request: asked,
      ...(await fetchPatientPage(asked)),
    })
  }
}
