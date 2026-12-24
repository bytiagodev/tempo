import { describe, expect, it } from 'vitest'
import {
  agendaPath,
  newAppointmentPath,
  readAgendaDay,
  readAgendaView,
} from '@/lib/agendaAddress'

const now = new Date('2026-07-14T23:30:00Z')

function dayFrom(query) {
  return readAgendaDay(new URLSearchParams(query), now)
}

describe('readAgendaDay', () => {
  it('takes the day from the address', () => {
    expect(dayFrom('dia=2026-12-25')).toBe('2026-12-25')
  })

  it('is today in Lisbon without one', () => {
    expect(dayFrom('')).toBe('2026-07-15')
  })

  it.each([
    'dia=',
    'dia=amanha',
    'dia=2026-02-30',
    'dia=2026-13-01',
    'dia=1999-12-31',
    'dia=9999-12-31',
  ])('is today for the unusable "%s"', (query) => {
    expect(dayFrom(query)).toBe('2026-07-15')
  })
})

describe('readAgendaView', () => {
  it('is the week only when the address asks for it', () => {
    const view = (query) => readAgendaView(new URLSearchParams(query))

    expect(view('vista=semana')).toBe('semana')
    expect(view('')).toBe('dia')
    expect(view('vista=mes')).toBe('dia')
    expect(view('vista=Semana')).toBe('dia')
  })
})

describe('newAppointmentPath', () => {
  it('starts from the day and, when one is shown, the physiotherapist', () => {
    expect(
      newAppointmentPath({
        lisbonDay: '2026-12-18',
        physiotherapistId: 'joana',
      }),
    ).toBe('/gestao/agenda/nova?dia=2026-12-18&fisioterapeuta=joana')
    expect(newAppointmentPath({ lisbonDay: '2026-12-18' })).toBe(
      '/gestao/agenda/nova?dia=2026-12-18',
    )
  })
})

describe('agendaPath', () => {
  it('asks for the week beside the day and the physiotherapist', () => {
    expect(
      agendaPath({
        lisbonDay: '2026-12-18',
        physiotherapistId: 'joana',
        view: 'semana',
      }),
    ).toBe('/gestao/agenda?dia=2026-12-18&fisioterapeuta=joana&vista=semana')
    expect(agendaPath({ view: 'semana' })).toBe('/gestao/agenda?vista=semana')
    expect(agendaPath({ view: 'dia' })).toBe('/gestao/agenda')
  })

  it('carries the day and the physiotherapist', () => {
    expect(
      agendaPath({ lisbonDay: '2026-12-18', physiotherapistId: 'joana' }),
    ).toBe('/gestao/agenda?dia=2026-12-18&fisioterapeuta=joana')
  })

  it('carries the open appointment beside the rest', () => {
    expect(
      agendaPath({
        lisbonDay: '2026-12-18',
        physiotherapistId: 'joana',
        view: 'semana',
        appointmentId: 'a',
      }),
    ).toBe(
      '/gestao/agenda?dia=2026-12-18&fisioterapeuta=joana&vista=semana&consulta=a',
    )
  })

  it('leaves out what is not given', () => {
    expect(agendaPath()).toBe('/gestao/agenda')
    expect(agendaPath({ physiotherapistId: 'joana' })).toBe(
      '/gestao/agenda?fisioterapeuta=joana',
    )
  })
})
