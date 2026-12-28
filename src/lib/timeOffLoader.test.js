import { describe, expect, it, vi } from 'vitest'
import { createTimeOffLoader } from '@/lib/timeOffLoader'

describe('createTimeOffLoader', () => {
  it('loads the physiotherapists and what has not ended', async () => {
    const fetchTimeOff = vi.fn(async () => ['absence'])
    const load = createTimeOffLoader(async () => ['person'], fetchTimeOff)

    expect(await load()).toEqual({
      outcome: 'loaded',
      physiotherapists: ['person'],
      timeOff: ['absence'],
    })
    expect(fetchTimeOff).toHaveBeenCalledWith(expect.any(Date))
  })

  it('reports a failure', async () => {
    const load = createTimeOffLoader(
      async () => [],
      async () => {
        throw new Error('offline')
      },
    )

    expect(await load()).toEqual({ outcome: 'failed' })
  })
})
