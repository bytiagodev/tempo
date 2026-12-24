import { describe, expect, it, vi } from 'vitest'
import {
  createDeskBookingAction,
  createPatientSearchAction,
  deskBookingPath,
  keepsThePage,
  patientSearchPath,
} from '@/lib/deskBookingAction'

function requestWith(body) {
  return {
    request: new Request('http://localhost/', {
      method: 'post',
      body: JSON.stringify(body),
    }),
  }
}

describe('the patient search action', () => {
  it('answers with the text it searched for', async () => {
    const searchPatients = vi.fn(async () => ({
      outcome: 'patients_found',
      patients: [{ id: 'a' }],
    }))

    await expect(
      createPatientSearchAction(searchPatients)(
        requestWith({ searchText: 'Ana' }),
      ),
    ).resolves.toEqual({
      searchText: 'Ana',
      outcome: 'patients_found',
      patients: [{ id: 'a' }],
    })
    expect(searchPatients).toHaveBeenCalledWith('Ana')
  })

  it('answers a failure with an error status', async () => {
    const answer = await createPatientSearchAction(async () => ({
      outcome: 'failed',
    }))(requestWith({ searchText: 'Ana' }))

    expect(answer.init.status).toBe(503)
    expect(answer.data).toEqual({ searchText: 'Ana', outcome: 'failed' })
  })
})

describe('the desk booking action', () => {
  it('hands the request over and gives the report back', async () => {
    const booking = { serviceId: 'sessao', patient: { id: 'a' } }
    const bookFromDesk = vi.fn(async () => ({ outcome: 'slot_unavailable' }))

    await expect(
      createDeskBookingAction(bookFromDesk)(requestWith(booking)),
    ).resolves.toEqual({ outcome: 'slot_unavailable' })
    expect(bookFromDesk).toHaveBeenCalledWith(booking)
  })

  it('answers a failure with an error status', async () => {
    const answer = await createDeskBookingAction(async () => ({
      outcome: 'failed',
    }))(requestWith({}))

    expect(answer.init.status).toBe(503)
  })
})

describe('keepsThePage', () => {
  it.each([patientSearchPath, deskBookingPath])(
    'keeps the page loaded after %s unless the access ended',
    (formAction) => {
      const keepsAfter = (outcome) =>
        keepsThePage({ formAction, actionResult: { outcome } })

      expect(keepsAfter('slot_unavailable')).toBe(true)
      expect(keepsAfter('patients_found')).toBe(true)
      expect(keepsAfter('access_refused')).toBe(false)
    },
  )

  it('leaves other actions alone', () => {
    expect(keepsThePage({ formAction: '/gestao/sair' })).toBe(false)
    expect(keepsThePage({})).toBe(false)
  })
})
