import { describe, expect, it } from 'vitest'
import {
  readStatusChangeOutcome,
  statusChangeText,
} from '@/lib/appointmentStatusOutcome'

const failedText = 'Não foi possível guardar a alteração. Tente de novo.'

describe('readStatusChangeOutcome', () => {
  it('is a change only without an error', () => {
    expect(readStatusChangeOutcome(null)).toBe('changed')
  })

  it.each([
    'status_changed',
    'slot_unavailable',
    'appointment_not_started',
    'appointment_not_found',
  ])('recognises the refusal %s', (message) => {
    expect(readStatusChangeOutcome({ code: 'P0001', message })).toBe(message)
  })

  it.each(['42501', 'PGRST301', 'PGRST303'])(
    'tells an access refusal (%s) from a failure',
    (code) => {
      expect(readStatusChangeOutcome({ code, message: 'no' })).toBe(
        'access_refused',
      )
    },
  )

  it('is a failure for anything else', () => {
    expect(readStatusChangeOutcome({ message: 'Failed to fetch' })).toBe(
      'failed',
    )
    expect(
      readStatusChangeOutcome({
        code: 'P0001',
        message: 'transition_not_allowed',
      }),
    ).toBe('failed')
  })
})

describe('statusChangeText', () => {
  it.each([
    ['concluida', 'Consulta registada como concluída.'],
    ['faltou', 'Consulta registada como falta.'],
    ['confirmada', 'Consulta reposta como confirmada.'],
  ])('says the change to %s', (newStatus, text) => {
    expect(statusChangeText({ outcome: 'changed', newStatus })).toBe(text)
  })

  it.each(['failed', 'access_refused', 'something_new'])(
    'says %s was not saved',
    (outcome) => {
      expect(statusChangeText({ outcome, newStatus: 'concluida' })).toBe(
        failedText,
      )
    },
  )

  it('says why the time of a cancelled appointment cannot be used', () => {
    expect(
      statusChangeText({
        outcome: 'slot_unavailable',
        newStatus: 'confirmada',
      }),
    ).toMatch(/já não está livre.*continua cancelada/)
  })
})
