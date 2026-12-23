import { buildAgenda } from '@/lib/agenda'
import { readAgendaDay } from '@/lib/agendaAddress'
import { lisbonDayOf } from '@/lib/time'

export function createAgendaLoader(fetchRows) {
  return async function loadAgenda({ request }) {
    const now = new Date()
    const lisbonDay = readAgendaDay(new URL(request.url).searchParams, now)
    const shown = { lisbonDay, today: lisbonDayOf(now) }

    try {
      const rows = await fetchRows(lisbonDay)

      return { ...shown, agenda: buildAgenda({ now, lisbonDay, ...rows }) }
    } catch {
      return { ...shown, agenda: null }
    }
  }
}
