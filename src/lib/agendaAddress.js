import { isLisbonDay, lisbonDayOf } from '@/lib/time'

export const dayParameter = 'dia'
export const physiotherapistParameter = 'fisioterapeuta'
export const viewParameter = 'vista'
export const appointmentParameter = 'consulta'
export const weekView = 'semana'
export const dayView = 'dia'

const agendaPagePath = '/gestao/agenda'
const newAppointmentPagePath = '/gestao/agenda/nova'
const moveAppointmentPagePath = '/gestao/agenda/remarcar'
const firstShownDay = '2000-01-01'
const lastShownDay = '2099-12-31'

export function readAgendaDay(searchParams, now) {
  const day = searchParams.get(dayParameter)
  const usable =
    day !== null &&
    isLisbonDay(day) &&
    day >= firstShownDay &&
    day <= lastShownDay

  return usable ? day : lisbonDayOf(now)
}

export function readAgendaView(searchParams) {
  return searchParams.get(viewParameter) === weekView ? weekView : dayView
}

export function newAppointmentPath({ lisbonDay, physiotherapistId }) {
  const searchParams = new URLSearchParams({ [dayParameter]: lisbonDay })

  if (physiotherapistId) {
    searchParams.set(physiotherapistParameter, physiotherapistId)
  }

  return `${newAppointmentPagePath}?${searchParams}`
}

export function moveAppointmentPath({ appointmentId, lisbonDay }) {
  const searchParams = new URLSearchParams({
    [appointmentParameter]: appointmentId,
    [dayParameter]: lisbonDay,
  })

  return `${moveAppointmentPagePath}?${searchParams}`
}

export function agendaPath({
  lisbonDay,
  physiotherapistId,
  view,
  appointmentId,
} = {}) {
  const searchParams = new URLSearchParams()

  if (lisbonDay) searchParams.set(dayParameter, lisbonDay)
  if (physiotherapistId) {
    searchParams.set(physiotherapistParameter, physiotherapistId)
  }
  if (view === weekView) searchParams.set(viewParameter, weekView)
  if (appointmentId) searchParams.set(appointmentParameter, appointmentId)

  const query = searchParams.toString()
  return query ? `${agendaPagePath}?${query}` : agendaPagePath
}
