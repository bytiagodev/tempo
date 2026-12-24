import { data } from 'react-router'

export const patientSearchPath = '/gestao/consulta/pacientes'
export const deskBookingPath = '/gestao/consulta/marcar'

function reply(report) {
  return report.outcome === 'failed' ? data(report, { status: 503 }) : report
}

export function createPatientSearchAction(searchPatients) {
  return async function patientSearchAction({ request }) {
    const { searchText } = await request.json()

    return reply({ searchText, ...(await searchPatients(searchText)) })
  }
}

export function createDeskBookingAction(bookFromDesk) {
  return async function deskBookingAction({ request }) {
    return reply(await bookFromDesk(await request.json()))
  }
}

export function keepsThePage({ formAction, actionResult }) {
  return (
    [patientSearchPath, deskBookingPath].includes(formAction) &&
    actionResult?.outcome !== 'access_refused'
  )
}
