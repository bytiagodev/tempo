import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPatientDetails } from '@/lib/patientRecordData'
import { savePatient } from '@/lib/patientSaveRequest'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/supabase', () => ({ supabase: { rpc: vi.fn() } }))
vi.mock('@/lib/patientRecordData', () => ({ fetchPatientDetails: vi.fn() }))

const details = {
  fullName: 'Maria Silva',
  phone: '912345678',
  email: null,
  nif: null,
  internalNote: 'De manhã.',
}
const storedNames = {
  full_name: 'Maria Silva',
  phone: '912345678',
  email: null,
  nif: null,
  internal_note: 'De manhã.',
}
const newArguments = {
  new_full_name: 'Maria Silva',
  new_phone: '912345678',
  new_email: null,
  new_nif: null,
  new_internal_note: 'De manhã.',
}

const answerWith = (error) =>
  supabase.rpc.mockResolvedValue({ data: null, error })

const update = () =>
  savePatient({
    isNew: false,
    patientId: 'maria',
    knownDetails: [details],
    details,
  })

beforeEach(() => {
  vi.clearAllMocks()
  answerWith(null)
})

describe('savePatient', () => {
  it('creates under the chosen id', async () => {
    await expect(
      savePatient({
        isNew: true,
        patientId: 'novo',
        knownDetails: [],
        details,
      }),
    ).resolves.toEqual({ outcome: 'saved', patientId: 'novo' })
    expect(supabase.rpc).toHaveBeenCalledWith('create_patient', {
      new_patient_id: 'novo',
      known_details: [],
      ...newArguments,
    })
  })

  it('updates with what the person has seen', async () => {
    await expect(update()).resolves.toEqual({
      outcome: 'saved',
      patientId: 'maria',
    })
    expect(supabase.rpc).toHaveBeenCalledWith('update_patient', {
      target_patient_id: 'maria',
      known_details: [storedNames],
      ...newArguments,
    })
  })

  it('gives only the other patient id for a duplicate', async () => {
    answerWith({ code: 'P0001', message: 'patient_exists', details: 'outro' })

    await expect(update()).resolves.toEqual({
      outcome: 'patient_exists',
      otherPatientId: 'outro',
    })
  })

  it('reads the record again when someone else changed it', async () => {
    answerWith({ code: 'P0001', message: 'patient_changed' })
    fetchPatientDetails.mockResolvedValue(details)

    await expect(update()).resolves.toEqual({
      outcome: 'patient_changed',
      current: details,
    })
  })

  it.each([
    ['gone', async () => null, 'patient_not_found'],
    [
      'unreadable',
      async () => Promise.reject(new Error('network')),
      'unread_change',
    ],
  ])('says so when the changed record is %s', async (unused, read, outcome) => {
    answerWith({ code: 'P0001', message: 'patient_changed' })
    fetchPatientDetails.mockImplementation(read)

    await expect(update()).resolves.toEqual({ outcome })
  })

  it.each([
    [{ code: '42501', message: 'staff_only' }, 'access_refused'],
    [{ code: 'PGRST301', message: 'JWT expired' }, 'access_refused'],
    [{ code: 'P0001', message: 'patient_not_found' }, 'patient_not_found'],
    [{ code: 'P0001', message: 'invalid_details' }, 'invalid_details'],
    [{ code: 'P0001', message: 'save_failed' }, 'failed'],
    [{ code: '', message: 'TypeError: Failed to fetch' }, 'failed'],
  ])('reads %o as %s', async (error, outcome) => {
    answerWith(error)

    await expect(update()).resolves.toEqual({ outcome })
  })

  it('counts a call that throws as failed', async () => {
    supabase.rpc.mockRejectedValue(new Error('network'))

    await expect(update()).resolves.toEqual({ outcome: 'failed' })
  })
})
