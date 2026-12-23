import { describe, expect, it } from 'vitest'
import {
  availableStatusChanges,
  displayStatus,
  storedStatus,
} from '@/lib/appointmentStatus'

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

describe('storedStatus', () => {
  it('is confirmed for an appointment left to record', () => {
    expect(storedStatus('por_registar')).toBe('confirmada')
    expect(storedStatus('faltou')).toBe('faltou')
  })
})

describe('availableStatusChanges', () => {
  const startsAt = '2026-12-18T10:00:00+00:00'

  function changesAt(now, status = 'confirmada') {
    return availableStatusChanges({ status, startsAt }, new Date(now))
  }

  it('offers nothing for a confirmed appointment before it starts', () => {
    expect(changesAt('2026-12-18T09:59:59.999Z')).toEqual([])
  })

  it('offers done and missed exactly from the start time', () => {
    expect(changesAt('2026-12-18T10:00:00.000Z')).toEqual([
      'concluida',
      'faltou',
    ])
    expect(changesAt('2026-12-18T12:00:00.000Z', 'por_registar')).toEqual([
      'concluida',
      'faltou',
    ])
  })

  it.each(['concluida', 'faltou', 'cancelada'])(
    'offers only the undo for %s, before and after the start',
    (status) => {
      expect(changesAt('2026-12-18T08:00:00Z', status)).toEqual(['confirmada'])
      expect(changesAt('2026-12-18T12:00:00Z', status)).toEqual(['confirmada'])
    },
  )
})
