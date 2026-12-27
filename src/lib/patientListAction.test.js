import { describe, expect, it, vi } from 'vitest'
import { keepsThePage } from '@/lib/deskBookingAction'
import { patientListRequestPath } from '@/lib/patientList'
import { createPatientListAction } from '@/lib/patientListAction'
import { createPatientListMemory } from '@/lib/patientListMemory'

const asked = { searchText: 'Ana', filter: 'all', sort: 'name', page: 1 }

function requestWith(body) {
  return {
    request: new Request('http://localhost/', {
      method: 'post',
      body: JSON.stringify(body),
    }),
  }
}

describe('the patient list action', () => {
  it('answers with what was asked', async () => {
    const fetchPatientPage = vi.fn(async () => ({
      outcome: 'patients_listed',
      patients: [],
    }))

    await expect(
      createPatientListAction(fetchPatientPage)(requestWith(asked)),
    ).resolves.toEqual({
      request: asked,
      outcome: 'patients_listed',
      patients: [],
    })
    expect(fetchPatientPage).toHaveBeenCalledWith(asked)
  })

  it('answers a failure with an error status', async () => {
    const answer = await createPatientListAction(async () => ({
      outcome: 'failed',
    }))(requestWith(asked))

    expect(answer.init.status).toBe(503)
    expect(answer.data).toEqual({ request: asked, outcome: 'failed' })
  })

  it('keeps the page loaded unless the access ended', () => {
    const keepsAfter = (outcome) =>
      keepsThePage({
        formAction: patientListRequestPath,
        actionResult: { outcome },
      })

    expect(keepsAfter('patients_listed')).toBe(true)
    expect(keepsAfter('access_refused')).toBe(false)
  })
})

describe('the memory of the patient list', () => {
  it('gives back what a history entry showed', () => {
    const memory = createPatientListMemory()
    memory.remember('first', { typedText: 'Ana' })

    expect(memory.recall('first')).toEqual({ typedText: 'Ana' })
    expect(memory.recall('second')).toBeUndefined()
  })

  it('forgets everything when asked', () => {
    const memory = createPatientListMemory()
    memory.remember('first', { typedText: 'Ana' })
    memory.remember('second', { typedText: 'Rui' })

    memory.forgetEverything()

    expect(memory.recall('first')).toBeUndefined()
    expect(memory.recall('second')).toBeUndefined()
  })

  it('forgets the oldest entry after twenty', () => {
    const memory = createPatientListMemory()

    for (let entry = 1; entry <= 21; entry += 1) {
      memory.remember(`entry-${entry}`, { typedText: String(entry) })
    }

    expect(memory.recall('entry-1')).toBeUndefined()
    expect(memory.recall('entry-2')).toEqual({ typedText: '2' })
    expect(memory.recall('entry-21')).toEqual({ typedText: '21' })
  })
})
