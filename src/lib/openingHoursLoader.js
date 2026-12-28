import { openingHoursFailed, toOpeningHours } from '@/lib/openingHours'

export const openingHoursPath = '/dados/horario'

export function createOpeningHoursLoader(fetchRows) {
  return async () => {
    try {
      return { status: 'ready', groups: toOpeningHours(await fetchRows()) }
    } catch {
      return openingHoursFailed
    }
  }
}
