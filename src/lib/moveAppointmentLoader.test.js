import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createMoveAppointmentAction,
  moveAppointmentPath,
} from '@/lib/moveAppointmentAction'
import { keepsThePage } from '@/lib/deskBookingAction'
import { createMoveAppointmentLoader } from '@/lib/moveAppointmentLoader'

const address = {
  request: new Request(
    'http://localhost/gestao/agenda/remarcar?consulta=own&dia=2026-12-21',
  ),
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-18T10:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the move loader', () => {
  it('gives the appointment and the times from its day', async () => {
    const fetchAppointment = vi.fn(async () => ({ id: 'own' }))
    const fetchRows = vi.fn(async () => ({ services: [] }))

    await expect(
      createMoveAppointmentLoader(fetchAppointment, fetchRows)(address),
    ).resolves.toEqual({
      lisbonDay: '2026-12-21',
      lastLoadedDay: '2027-01-03',
      rows: { services: [] },
      appointment: { id: 'own' },
      failed: false,
    })
    expect(fetchAppointment).toHaveBeenCalledWith('own')
  })

  it('tells a failure apart from an appointment that does not exist', async () => {
    const load = (fetchAppointment) =>
      createMoveAppointmentLoader(fetchAppointment, async () => ({}))(address)

    await expect(load(async () => null)).resolves.toMatchObject({
      appointment: null,
      failed: false,
    })
    await expect(
      load(async () => {
        throw new Error('down')
      }),
    ).resolves.toMatchObject({ appointment: null, failed: true })
  })
})

describe('the move action', () => {
  function answer(outcome) {
    const request = new Request('http://localhost/', {
      method: 'post',
      body: JSON.stringify({ appointmentId: 'own' }),
    })

    return createMoveAppointmentAction(async () => ({ outcome }))({ request })
  }

  it('gives the report back, a failure with an error status', async () => {
    await expect(answer('moved')).resolves.toEqual({ outcome: 'moved' })
    await expect(answer('failed')).resolves.toMatchObject({
      init: { status: 503 },
    })
  })

  it('keeps the page loaded unless the access ended', () => {
    const keepsAfter = (outcome) =>
      keepsThePage({
        formAction: moveAppointmentPath,
        actionResult: { outcome },
      })

    expect(keepsAfter('slot_unavailable')).toBe(true)
    expect(keepsAfter('access_refused')).toBe(false)
  })
})
