import { moveAppointmentPath } from '@/lib/moveAppointmentAction'
import { patientListRequestPath } from '@/lib/patientList'
import { patientSavePath } from '@/lib/patientSaveAction'
import { replyWithStatus } from '@/lib/replyWithStatus'
import { workingHoursSavePath } from '@/lib/workingHoursAction'

export const patientSearchPath = '/gestao/consulta/pacientes'
export const deskBookingPath = '/gestao/consulta/marcar'

const pathsThatKeepThePage = [
  patientSearchPath,
  deskBookingPath,
  moveAppointmentPath,
  patientListRequestPath,
  patientSavePath,
  workingHoursSavePath,
]

export function createPatientSearchAction(searchPatients) {
  return async function patientSearchAction({ request }) {
    const { searchText } = await request.json()

    return replyWithStatus({
      searchText,
      ...(await searchPatients(searchText)),
    })
  }
}

export function createDeskBookingAction(bookFromDesk) {
  return async function deskBookingAction({ request }) {
    return replyWithStatus(await bookFromDesk(await request.json()))
  }
}

export function keepsThePage({ formAction, actionResult }) {
  return (
    pathsThatKeepThePage.includes(formAction) &&
    actionResult?.outcome !== 'access_refused'
  )
}
