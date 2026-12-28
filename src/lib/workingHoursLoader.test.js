import { describe, expect, it, vi } from 'vitest'
import {
  createWorkingHoursLoader,
  workingHoursPath,
} from '@/lib/workingHoursLoader'

const joana = { id: 'joana', full_name: 'Joana Sarmento' }
const duarte = { id: 'duarte', full_name: 'Duarte Meireles' }

function load(
  address,
  {
    physiotherapists = [joana, duarte],
    fetchWorkingHours = vi.fn(async () => [
      { weekday: 2, starts_at: '09:00:00', ends_at: '13:00:00' },
    ]),
  } = {},
) {
  const loader = createWorkingHoursLoader(
    async () => physiotherapists,
    fetchWorkingHours,
  )

  return loader({ request: new Request(`http://site.test${address}`) })
}

describe('createWorkingHoursLoader', () => {
  it('opens the first physiotherapist when the address names none', async () => {
    const loaded = await load('/gestao/horario')

    expect(loaded.outcome).toBe('loaded')
    expect(loaded.physiotherapist).toEqual(joana)
    expect(loaded.week[2]).toEqual([{ startsAt: '09:00', endsAt: '13:00' }])
  })

  it('opens the physiotherapist in the address', async () => {
    const fetchWorkingHours = vi.fn(async () => [])

    const loaded = await load(workingHoursPath('duarte'), { fetchWorkingHours })

    expect(loaded.physiotherapist).toEqual(duarte)
    expect(fetchWorkingHours).toHaveBeenCalledWith('duarte')
  })

  it('falls back to the first for an unknown or former one', async () => {
    const loaded = await load(workingHoursPath('gone'))

    expect(loaded.physiotherapist).toEqual(joana)
  })

  it('says when there is nobody to set hours for', async () => {
    expect(await load('/gestao/horario', { physiotherapists: [] })).toEqual({
      outcome: 'no_physiotherapist',
    })
  })

  it('reports a read that failed', async () => {
    const fetchWorkingHours = async () => {
      throw new Error('offline')
    }

    expect(await load('/gestao/horario', { fetchWorkingHours })).toEqual({
      outcome: 'failed',
    })
  })
})
