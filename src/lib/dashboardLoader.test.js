import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDashboardLoader } from '@/lib/dashboardLoader'

afterEach(() => {
  vi.useRealTimers()
})

describe('createDashboardLoader', () => {
  it('asks for the rows at the moment it runs and builds the dashboard', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-18T10:00:00Z'))
    const fetchRows = vi.fn(async (now) => ({
      now,
      todayRows: [],
      upcomingRows: [],
    }))

    const { dashboard } = await createDashboardLoader(fetchRows)()

    expect(fetchRows).toHaveBeenCalledWith(new Date('2026-12-18T10:00:00Z'))
    expect(dashboard).toMatchObject({ lisbonDay: '2026-12-18', next: null })
  })

  it('returns no dashboard when loading fails', async () => {
    const fetchRows = vi.fn(async () => {
      throw new Error('network')
    })

    expect(await createDashboardLoader(fetchRows)()).toEqual({
      dashboard: null,
    })
  })
})
