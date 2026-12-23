import { data } from 'react-router'

export const appointmentStatusPath = '/gestao/consulta/estado'

export function createAppointmentStatusAction(changeStatus) {
  return async function appointmentStatusAction({ request }) {
    const change = await request.json()
    const report = { ...change, outcome: await changeStatus(change) }

    return report.outcome === 'failed' ? data(report, { status: 503 }) : report
  }
}
