import { buildDashboard } from '@/lib/dashboard'

export function createDashboardLoader(fetchRows) {
  return async function loadDashboard() {
    try {
      return { dashboard: buildDashboard(await fetchRows(new Date())) }
    } catch {
      return { dashboard: null }
    }
  }
}
