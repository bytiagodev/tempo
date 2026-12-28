import { describe, expect, it } from 'vitest'
import { openingHoursFailed } from '@/lib/openingHours'
import { createOpeningHoursLoader } from '@/lib/openingHoursLoader'

describe('createOpeningHoursLoader', () => {
  it('turns the rows into the hours to show', async () => {
    const load = createOpeningHoursLoader(async () => [
      { weekday: 6, starts_at: '09:00:00', ends_at: '13:00:00' },
    ])

    const openingHours = await load()

    expect(openingHours.status).toBe('ready')
    expect(openingHours.groups.map(({ days }) => days)).toEqual([
      'Segunda a sexta',
      'Sábado',
      'Domingo',
    ])
  })

  it('takes a clinic without hours as an answer, not a failure', async () => {
    const load = createOpeningHoursLoader(async () => [])

    await expect(load()).resolves.toMatchObject({ status: 'ready' })
  })

  it('says so when the hours cannot be read, without an error', async () => {
    const load = createOpeningHoursLoader(async () => {
      throw new Error('offline')
    })

    await expect(load()).resolves.toBe(openingHoursFailed)
  })
})
