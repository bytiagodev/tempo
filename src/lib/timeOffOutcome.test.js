import { describe, expect, it } from 'vitest'
import {
  addTimeOffRefusalText,
  readAddTimeOffOutcome,
  readRemoveTimeOffOutcome,
  timeOffWarningTitle,
} from '@/lib/timeOffOutcome'

const refused = (error) => readAddTimeOffOutcome({ data: null, error }, [])

describe('readAddTimeOffOutcome', () => {
  it('reads a saved absence', () => {
    expect(
      readAddTimeOffOutcome({ data: { saved: true }, error: null }, []),
    ).toEqual({ outcome: 'saved' })
  })

  it('reads a warning and knows one that replaces another', () => {
    const data = { saved: false, affected: [{ id: 'a' }] }

    expect(readAddTimeOffOutcome({ data, error: null }, [])).toEqual({
      outcome: 'affected',
      appointments: [{ id: 'a' }],
      changedSinceWarning: false,
    })
    expect(
      readAddTimeOffOutcome({ data, error: null }, ['b']).changedSinceWarning,
    ).toBe(true)
  })

  it.each([
    'time_off_exists',
    'time_off_already_saved',
    'physiotherapist_unavailable',
    'invalid_details',
    'last_day_before_first',
    'end_before_start',
    'first_day_in_the_past',
    'too_far_ahead',
    'too_long',
    'already_over',
  ])('knows the refusal %s', (message) => {
    expect(refused({ code: 'P0001', message })).toEqual({ outcome: message })
    expect(addTimeOffRefusalText(message)).not.toBe(
      addTimeOffRefusalText('failed'),
    )
  })

  it('knows a refused account and any other failure', () => {
    expect(refused({ code: '42501', message: 'staff_only' })).toEqual({
      outcome: 'access_refused',
    })
    expect(refused({ code: 'XX000', message: 'toString' })).toEqual({
      outcome: 'failed',
    })
    expect(addTimeOffRefusalText('failed')).toBe(
      'Não foi possível guardar. Tente de novo: se já ficou guardado, não fica repetido.',
    )
  })
})

describe('timeOffWarningTitle', () => {
  const title = (count, changedSinceWarning = false) =>
    timeOffWarningTitle({
      appointments: Array.from({ length: count }),
      changedSinceWarning,
    })

  it('counts the appointments inside', () => {
    expect(title(1)).toBe(
      '1 consulta marcada fica dentro deste período. Ainda nada foi guardado.',
    )
    expect(title(3)).toBe(
      '3 consultas marcadas ficam dentro deste período. Ainda nada foi guardado.',
    )
  })

  it('says when they changed since the warning', () => {
    expect(title(2, true)).toBe(
      'As consultas afetadas mudaram e nada foi guardado. 2 consultas marcadas ficam dentro deste período.',
    )
    expect(title(0, true)).toBe(
      'Já nenhuma consulta fica dentro deste período. Nada foi guardado: guarde de novo.',
    )
  })
})

describe('readRemoveTimeOffOutcome', () => {
  it('reads a removal, a refused account and a failure', () => {
    expect(readRemoveTimeOffOutcome({ error: null })).toEqual({
      outcome: 'removed',
    })
    expect(readRemoveTimeOffOutcome({ error: { code: '42501' } })).toEqual({
      outcome: 'access_refused',
    })
    expect(readRemoveTimeOffOutcome({ error: { code: 'XX000' } })).toEqual({
      outcome: 'failed',
    })
  })
})
