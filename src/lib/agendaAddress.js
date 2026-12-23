import { isLisbonDay, lisbonDayOf } from '@/lib/time'

export const dayParameter = 'dia'
export const physiotherapistParameter = 'fisioterapeuta'

const agendaPagePath = '/gestao/agenda'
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

export function agendaPath({ lisbonDay, physiotherapistId } = {}) {
  const searchParams = new URLSearchParams()

  if (lisbonDay) searchParams.set(dayParameter, lisbonDay)
  if (physiotherapistId) {
    searchParams.set(physiotherapistParameter, physiotherapistId)
  }

  const query = searchParams.toString()
  return query ? `${agendaPagePath}?${query}` : agendaPagePath
}
