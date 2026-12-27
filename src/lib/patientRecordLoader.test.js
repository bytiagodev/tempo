import { describe, expect, it, vi } from 'vitest'
import { createPatientRecordLoader } from '@/lib/patientRecordLoader'

const id = '0b6f0c9e-1d2a-4b3c-8d4e-5f6a7b8c9d0e'
const record = { patient: { fullName: 'Maria Silva' }, appointments: [] }

describe('createPatientRecordLoader', () => {
  it('gives the record of the patient in the address', async () => {
    const fetchRecord = vi.fn(async () => record)
    const load = createPatientRecordLoader(fetchRecord)

    await expect(load({ params: { id } })).resolves.toEqual({
      outcome: 'found',
      record,
    })
    expect(fetchRecord).toHaveBeenCalledWith(id)
  })

  it('says nobody was found without asking when the id is not a UUID', async () => {
    const fetchRecord = vi.fn()
    const load = createPatientRecordLoader(fetchRecord)

    await expect(load({ params: { id: 'abc' } })).resolves.toEqual({
      outcome: 'not_found',
    })
    expect(fetchRecord).not.toHaveBeenCalled()
  })

  it('tells nobody found apart from a failed connection', async () => {
    const nobody = createPatientRecordLoader(async () => null)
    const offline = createPatientRecordLoader(async () => {
      throw new Error('network')
    })

    await expect(nobody({ params: { id } })).resolves.toEqual({
      outcome: 'not_found',
    })
    await expect(offline({ params: { id } })).resolves.toEqual({
      outcome: 'failed',
    })
  })
})
