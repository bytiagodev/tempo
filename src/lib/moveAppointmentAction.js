import { data } from 'react-router'

export const moveAppointmentPath = '/gestao/consulta/remarcar'

export function createMoveAppointmentAction(moveAppointment) {
  return async function moveAppointmentAction({ request }) {
    const report = await moveAppointment(await request.json())

    return report.outcome === 'failed' ? data(report, { status: 503 }) : report
  }
}
