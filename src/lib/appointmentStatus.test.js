import { describe, expect, it } from 'vitest'
import { displayStatus } from '@/lib/appointmentStatus'

const endsAt = '2026-12-18T10:45:00+00:00'

function statusAt(now, status = 'confirmada') {
  return displayStatus({ status, endsAt }, new Date(now))
}

describe('displayStatus', () => {
  it('stays confirmed until the end time', () => {
    expect(statusAt('2026-12-18T10:44:59.999Z')).toBe('confirmada')
  })

  it('is to be recorded exactly at the end time and after it', () => {
    expect(statusAt('2026-12-18T10:45:00.000Z')).toBe('por_registar')
    expect(statusAt('2026-12-19T00:00:00.000Z')).toBe('por_registar')
  })

  it('leaves every other status as it is', () => {
    for (const status of ['concluida', 'faltou', 'cancelada']) {
      expect(statusAt('2026-12-20T00:00:00Z', status)).toBe(status)
    }
  })
})
