import { readAgendaDay } from '@/lib/agendaAddress'
import { closestDeskDay, lastDayToLoad } from '@/lib/deskBooking'

export const deskTimesPath = '/gestao/consulta/horas'

export function createDeskBookingLoader(fetchRows) {
  return async function loadDeskBooking({ request }) {
    const now = new Date()
    const { searchParams } = new URL(request.url)
    const lisbonDay = closestDeskDay(readAgendaDay(searchParams, now), now)
    const lastLoadedDay = lastDayToLoad(lisbonDay, now)

    try {
      const rows = await fetchRows(lisbonDay, lastLoadedDay)

      return { lisbonDay, lastLoadedDay, rows }
    } catch {
      return { lisbonDay, lastLoadedDay, rows: null }
    }
  }
}
