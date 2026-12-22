import { describe, expect, it } from 'vitest'
import { readConfirmation } from '@/lib/bookingConfirmation'

const state = {
  reference: 'TP-AB12',
  service: { name: 'Sessão de fisioterapia' },
  physiotherapistName: 'Duarte Meireles',
  appointmentStart: '2026-12-16T09:00:00.000Z',
}

describe('readConfirmation', () => {
  it('reads what the confirmation shows', () => {
    expect(readConfirmation(state)).toEqual({
      reference: 'TP-AB12',
      serviceName: 'Sessão de fisioterapia',
      physiotherapistName: 'Duarte Meireles',
      appointmentStart: '2026-12-16T09:00:00.000Z',
    })
  })

  it.each([undefined, '', {}])(
    'keeps the rest when the physiotherapist is %j',
    (physiotherapistName) => {
      expect(readConfirmation({ ...state, physiotherapistName })).toEqual({
        reference: 'TP-AB12',
        serviceName: 'Sessão de fisioterapia',
        physiotherapistName: undefined,
        appointmentStart: '2026-12-16T09:00:00.000Z',
      })
    },
  )

  it.each([
    ['no state', null],
    ['text', 'TP-AB12'],
    ['an empty object', {}],
    ['no reference', { ...state, reference: '' }],
    ['a reference that is not text', { ...state, reference: 12 }],
    ['no service', { ...state, service: undefined }],
    ['a service with no name', { ...state, service: {} }],
    ['a name that is not text', { ...state, service: { name: {} } }],
    ['no time', { ...state, appointmentStart: undefined }],
    ['an impossible time', { ...state, appointmentStart: 'amanhã' }],
  ])('gives nothing for %s', (_case, damagedState) => {
    expect(readConfirmation(damagedState)).toBeNull()
  })
})
