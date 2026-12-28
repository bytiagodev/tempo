import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAvailability } from '@/lib/availabilityData'
import { homeDataUnavailable } from '@/lib/firstVisit'
import { fetchHomeData } from '@/lib/homeData'
import { fetchActiveServices, fetchBookableServices } from '@/lib/servicesData'

vi.mock('@/lib/availabilityData', () => ({ fetchAvailability: vi.fn() }))
vi.mock('@/lib/servicesData', () => ({
  fetchActiveServices: vi.fn(),
  fetchBookableServices: vi.fn(),
}))

const assessment = {
  id: '00000000-0000-4000-8000-000000000001',
  duration_minutes: 60,
}
const now = new Date('2026-12-14T08:00:00Z')

describe('fetchHomeData', () => {
  beforeEach(() => {
    fetchBookableServices.mockResolvedValue([assessment])
    fetchActiveServices.mockResolvedValue([assessment, { session_count: 10 }])
    fetchAvailability.mockResolvedValue({
      physiotherapists: [{ id: 'joana', full_name: 'Joana Sarmento' }],
      openIntervals: [
        {
          physiotherapist_id: 'joana',
          starts_at: '2026-12-15T09:00:00Z',
          ends_at: '2026-12-15T10:00:00Z',
        },
      ],
      busyIntervals: [],
    })
  })

  it('brings the services and the next free times together', async () => {
    const { services, firstVisit } = await fetchHomeData(now)

    expect(services).toEqual([assessment])
    expect(firstVisit.service).toBe(assessment)
    expect(firstVisit.freeTimes).toHaveLength(1)
    expect(fetchAvailability).toHaveBeenCalledWith(now)
  })

  it('still brings the prices when the availability fails', async () => {
    fetchAvailability.mockRejectedValue(new Error('offline'))

    await expect(fetchHomeData(now)).resolves.toEqual({
      services: [assessment],
      offersPack: true,
      firstVisit: { service: assessment, freeTimes: [] },
    })
  })

  it('knows when the pack is turned off', async () => {
    fetchActiveServices.mockResolvedValue([assessment])

    await expect(fetchHomeData(now)).resolves.toMatchObject({
      offersPack: false,
    })
  })

  it('resolves to the empty data when everything fails', async () => {
    fetchBookableServices.mockRejectedValue(new Error('offline'))
    fetchActiveServices.mockRejectedValue(new Error('offline'))
    fetchAvailability.mockRejectedValue(new Error('offline'))

    await expect(fetchHomeData(now)).resolves.toEqual(homeDataUnavailable)
  })
})
