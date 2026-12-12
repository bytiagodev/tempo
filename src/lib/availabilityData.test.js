import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAvailability } from '@/lib/availabilityData'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/supabase', () => ({ supabase: { rpc: vi.fn() } }))

const openRows = [{ starts_at: 'open-start', ends_at: 'open-end' }]
const busyRows = [{ starts_at: 'busy-start', ends_at: 'busy-end' }]
const now = new Date('2026-12-14T08:00:00Z')

function mockFunctions(results) {
  supabase.rpc.mockImplementation((functionName) =>
    Promise.resolve(results[functionName]),
  )
}

describe('fetchAvailability', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('asks for the opening and busy intervals of the whole booking window', async () => {
    mockFunctions({
      open_intervals: { data: openRows, error: null },
      busy_intervals: { data: busyRows, error: null },
    })

    await expect(fetchAvailability(now)).resolves.toEqual({
      openIntervals: openRows,
      busyIntervals: busyRows,
    })
    expect(supabase.rpc).toHaveBeenCalledWith('open_intervals', {
      first_day: '2026-12-14',
      last_day: '2027-01-11',
    })
    expect(supabase.rpc).toHaveBeenCalledWith('busy_intervals', {
      range_start: '2026-12-14T00:00:00.000Z',
      range_end: '2027-01-12T00:00:00.000Z',
    })
  })

  it.each(['open_intervals', 'busy_intervals'])(
    'throws the error from %s',
    async (failingFunction) => {
      const error = new Error('permission denied')
      mockFunctions({
        open_intervals: { data: openRows, error: null },
        busy_intervals: { data: busyRows, error: null },
        [failingFunction]: { data: null, error },
      })

      await expect(fetchAvailability(now)).rejects.toBe(error)
    },
  )
})
