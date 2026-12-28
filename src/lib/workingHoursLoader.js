import { physiotherapistParameter } from '@/lib/agendaAddress'
import { toWeek } from '@/lib/workingHours'

export const workingHoursPagePath = '/gestao/horario'

export function workingHoursPath(physiotherapistId) {
  const searchParams = new URLSearchParams({
    [physiotherapistParameter]: physiotherapistId,
  })

  return `${workingHoursPagePath}?${searchParams}`
}

export function createWorkingHoursLoader(
  fetchPhysiotherapists,
  fetchWorkingHours,
) {
  return async function loadWorkingHours({ request }) {
    try {
      const physiotherapists = await fetchPhysiotherapists()

      if (physiotherapists.length === 0) {
        return { outcome: 'no_physiotherapist' }
      }

      const requestedId = new URL(request.url).searchParams.get(
        physiotherapistParameter,
      )
      const physiotherapist =
        physiotherapists.find(({ id }) => id === requestedId) ??
        physiotherapists[0]

      return {
        outcome: 'loaded',
        physiotherapists,
        physiotherapist,
        week: toWeek(await fetchWorkingHours(physiotherapist.id)),
      }
    } catch {
      return { outcome: 'failed' }
    }
  }
}
