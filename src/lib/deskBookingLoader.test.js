import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDeskBookingLoader } from '@/lib/deskBookingLoader'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-18T10:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

function load(query, fetchRows) {
  return createDeskBookingLoader(fetchRows)({
    request: new Request(`http://localhost/gestao/agenda/nova${query}`),
  })
}

describe('the desk booking loader', () => {
  it('loads fourteen days from the one in the address', async () => {
    const rows = { services: [] }
    const fetchRows = vi.fn(async () => rows)

    await expect(load('?dia=2026-12-30', fetchRows)).resolves.toEqual({
      lisbonDay: '2026-12-30',
      lastLoadedDay: '2027-01-12',
      rows,
    })
    expect(fetchRows).toHaveBeenCalledWith('2026-12-30', '2027-01-12')
  })

  it.each([
    ['', '2026-12-18'],
    ['?dia=2026-12-01', '2026-12-18'],
    ['?dia=2027-12-01', '2027-06-16'],
  ])('starts "%s" on a day that can be booked', async (query, lisbonDay) => {
    await expect(load(query, async () => ({}))).resolves.toMatchObject({
      lisbonDay,
    })
  })

  it('says when the rows could not be loaded', async () => {
    await expect(
      load('?dia=2026-12-30', async () => {
        throw new Error('network')
      }),
    ).resolves.toMatchObject({ lisbonDay: '2026-12-30', rows: null })
  })
})
