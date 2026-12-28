import { describe, expect, it } from 'vitest'
import {
  affectedWarningTitle,
  readWorkingHoursOutcome,
  workingHoursRefusalText,
} from '@/lib/workingHoursOutcome'

const refused = (error) => readWorkingHoursOutcome({ data: null, error }, [])
const appointments = [{ id: 'a' }]

describe('readWorkingHoursOutcome', () => {
  it('reads a saved week', () => {
    expect(
      readWorkingHoursOutcome({ data: { saved: true }, error: null }, []),
    ).toEqual({ outcome: 'saved' })
  })

  it('reads a first warning', () => {
    const data = { saved: false, affected: appointments }

    expect(readWorkingHoursOutcome({ data, error: null }, [])).toEqual({
      outcome: 'affected',
      appointments,
      changedSinceWarning: false,
    })
  })

  it('knows a warning that replaces one already confirmed', () => {
    const data = { saved: false, affected: appointments }

    expect(readWorkingHoursOutcome({ data, error: null }, ['b'])).toMatchObject(
      { changedSinceWarning: true },
    )
  })

  it.each([
    'hours_changed',
    'physiotherapist_unavailable',
    'invalid_periods',
    'period_ends_before_start',
    'periods_overlap',
    'too_many_periods',
  ])('keeps the refusal %s', (message) => {
    expect(refused({ code: 'P0001', message })).toEqual({ outcome: message })
  })

  it('reads a lost right of access', () => {
    expect(refused({ code: '42501', message: 'admin_only' })).toEqual({
      outcome: 'access_refused',
    })
  })

  it('treats anything else as a failure', () => {
    expect(refused({ code: 'XX000', message: 'toString' })).toEqual({
      outcome: 'failed',
    })
  })
})

describe('workingHoursRefusalText', () => {
  it('says nothing was saved over newer hours', () => {
    expect(workingHoursRefusalText('hours_changed')).toContain(
      'nada foi guardado',
    )
  })

  it('offers another try after a failure', () => {
    expect(workingHoursRefusalText('failed')).toContain('Tente de novo')
  })
})

describe('affectedWarningTitle', () => {
  it.each([
    [
      1,
      false,
      '1 consulta marcada fica fora do novo horário. Ainda nada foi guardado.',
    ],
    [
      3,
      false,
      '3 consultas marcadas ficam fora do novo horário. Ainda nada foi guardado.',
    ],
    [
      2,
      true,
      'As consultas afetadas mudaram e nada foi guardado. 2 consultas marcadas ficam fora do novo horário.',
    ],
    [
      0,
      true,
      'Já nenhuma consulta fica fora do novo horário. Nada foi guardado: guarde de novo.',
    ],
  ])('counts %i, changed %s', (count, changedSinceWarning, title) => {
    expect(
      affectedWarningTitle({
        appointments: Array.from({ length: count }, () => ({})),
        changedSinceWarning,
      }),
    ).toBe(title)
  })
})
