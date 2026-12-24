import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fetchAvailability,
  fetchAvailabilityOfDays,
} from '@/lib/availabilityData'
import { fetchActivePhysiotherapists } from '@/lib/physiotherapistsData'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/physiotherapistsData', () => ({
  fetchActivePhysiotherapists: vi.fn(),
}))
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: vi.fn() } }))

const openRows = [{ starts_at: 'open-start', ends_at: 'open-end' }]
const busyRows = [{ starts_at: 'busy-start', ends_at: 'busy-end' }]
const physiotherapists = [{ id: 'joana', full_name: 'Joana Sarmento' }]
const now = new Date('2026-12-14T08:00:00Z')

function mockFunctions(results) {
  supabase.rpc.mockImplementation((functionName) =>
    Promise.resolve(results[functionName]),
  )
}

describe('fetchAvailability', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchActivePhysiotherapists.mockResolvedValue(physiotherapists)
  })

  it('asks for the intervals of each physiotherapist over the whole booking window', async () => {
    mockFunctions({
      physiotherapist_open_intervals: { data: openRows, error: null },
      physiotherapist_busy_intervals: { data: busyRows, error: null },
    })

    await expect(fetchAvailability(now)).resolves.toEqual({
      physiotherapists,
      openIntervals: openRows,
      busyIntervals: busyRows,
    })
    expect(supabase.rpc).toHaveBeenCalledWith(
      'physiotherapist_open_intervals',
      {
        first_day: '2026-12-14',
        last_day: '2027-01-11',
      },
    )
    expect(supabase.rpc).toHaveBeenCalledWith(
      'physiotherapist_busy_intervals',
      {
        range_start: '2026-12-14T00:00:00.000Z',
        range_end: '2027-01-12T00:00:00.000Z',
      },
    )
  })

  it.each(['physiotherapist_open_intervals', 'physiotherapist_busy_intervals'])(
    'throws the error from %s',
    async (failingFunction) => {
      const error = new Error('permission denied')
      mockFunctions({
        physiotherapist_open_intervals: { data: openRows, error: null },
        physiotherapist_busy_intervals: { data: busyRows, error: null },
        [failingFunction]: { data: null, error },
      })

      await expect(fetchAvailability(now)).rejects.toBe(error)
    },
  )

  it('throws the error from the physiotherapists', async () => {
    const error = new Error('permission denied')
    mockFunctions({
      physiotherapist_open_intervals: { data: openRows, error: null },
      physiotherapist_busy_intervals: { data: busyRows, error: null },
    })
    fetchActivePhysiotherapists.mockRejectedValue(error)

    await expect(fetchAvailability(now)).rejects.toBe(error)
  })
})

describe('fetchAvailabilityOfDays', () => {
  it('asks for whole Lisbon days, summer time included', async () => {
    vi.clearAllMocks()
    fetchActivePhysiotherapists.mockResolvedValue(physiotherapists)
    mockFunctions({
      physiotherapist_open_intervals: { data: openRows, error: null },
      physiotherapist_busy_intervals: { data: busyRows, error: null },
    })

    await fetchAvailabilityOfDays('2027-03-27', '2027-03-28')

    expect(supabase.rpc).toHaveBeenCalledWith(
      'physiotherapist_open_intervals',
      { first_day: '2027-03-27', last_day: '2027-03-28' },
    )
    expect(supabase.rpc).toHaveBeenCalledWith(
      'physiotherapist_busy_intervals',
      {
        range_start: '2027-03-27T00:00:00.000Z',
        range_end: '2027-03-28T23:00:00.000Z',
      },
    )
  })
})
