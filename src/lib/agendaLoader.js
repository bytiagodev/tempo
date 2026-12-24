import { buildAgenda } from '@/lib/agenda'
import { readAgendaDay, readAgendaView, weekView } from '@/lib/agendaAddress'
import { buildWeek, weekRange } from '@/lib/agendaWeek'
import { lisbonDayOf } from '@/lib/time'

async function loadDay(fetchRows, now, lisbonDay) {
  const rows = await fetchRows(lisbonDay)

  return { agenda: buildAgenda({ now, lisbonDay, ...rows }), week: null }
}

async function loadWeek(fetchRows, now, lisbonDay) {
  const { firstDay, lastDay } = weekRange(lisbonDay)
  const rows = await fetchRows(firstDay, lastDay)
  const week = buildWeek({ now, lisbonDay, ...rows })
  const { agenda } = week.days.find((day) => day.lisbonDay === lisbonDay)

  return { agenda, week }
}

export function createAgendaLoader(fetchRows) {
  return async function loadAgenda({ request }) {
    const now = new Date()
    const { searchParams } = new URL(request.url)
    const lisbonDay = readAgendaDay(searchParams, now)
    const view = readAgendaView(searchParams)
    const shown = { lisbonDay, view, today: lisbonDayOf(now) }
    const load = view === weekView ? loadWeek : loadDay

    try {
      return { ...shown, ...(await load(fetchRows, now, lisbonDay)) }
    } catch {
      return { ...shown, agenda: null, week: null }
    }
  }
}
