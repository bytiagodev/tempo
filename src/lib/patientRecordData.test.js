import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPatientRecord } from '@/lib/patientRecordData'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/supabase', () => ({ supabase: { from: vi.fn() } }))

const patientRow = {
  full_name: 'Maria Silva',
  phone: '912345678',
  email: null,
  nif: '123456789',
  internal_note: 'Prefere de manhã',
}
const appointmentRow = {
  id: 'a',
  starts_at: '2030-05-07T09:00:00+00:00',
  ends_at: '2030-05-07T09:45:00+00:00',
  status: 'faltou',
  services: { name: 'Sessão de fisioterapia' },
  physiotherapists: { full_name: 'Joana Sarmento' },
}

let asked

function createQuery(table, answer) {
  const query = {}
  const note = (method) =>
    vi.fn((...values) => {
      asked.push([table, method, ...values])
      return query
    })

  for (const method of ['select', 'eq', 'order']) query[method] = note(method)
  query.maybeSingle = vi.fn(async () => answer)
  query.range = vi.fn(async () => answer)

  return query
}

function answerWith({ patient, appointments }) {
  supabase.from.mockImplementation((table) =>
    createQuery(table, table === 'patients' ? patient : appointments),
  )
}

beforeEach(() => {
  asked = []
  supabase.from.mockReset()
})

describe('fetchPatientRecord', () => {
  it('reads only the columns shown, of that patient', async () => {
    answerWith({
      patient: { data: patientRow, error: null },
      appointments: { data: [appointmentRow], count: 1, error: null },
    })

    await expect(fetchPatientRecord('patient-id')).resolves.toEqual({
      patient: {
        fullName: 'Maria Silva',
        phone: '912345678',
        email: null,
        nif: '123456789',
        internalNote: 'Prefere de manhã',
      },
      appointments: [
        {
          id: 'a',
          startsAt: '2030-05-07T09:00:00+00:00',
          endsAt: '2030-05-07T09:45:00+00:00',
          status: 'faltou',
          serviceName: 'Sessão de fisioterapia',
          physiotherapistName: 'Joana Sarmento',
        },
      ],
    })
    expect(asked).toContainEqual([
      'patients',
      'select',
      'full_name, phone, email, nif, internal_note',
    ])
    expect(asked).toContainEqual(['patients', 'eq', 'id', 'patient-id'])
    expect(asked).toContainEqual([
      'appointments',
      'select',
      'id, starts_at, ends_at, status, services(name), physiotherapists(full_name)',
      { count: 'exact' },
    ])
    expect(asked).toContainEqual([
      'appointments',
      'eq',
      'patient_id',
      'patient-id',
    ])
  })

  it('gives nothing for a patient that is not there', async () => {
    answerWith({
      patient: { data: null, error: null },
      appointments: { data: [], count: 0, error: null },
    })

    await expect(fetchPatientRecord('patient-id')).resolves.toBeNull()
  })

  it.each(['patient', 'appointments'])(
    'fails when the %s cannot be read, instead of showing part of the record',
    async (failing) => {
      const answers = {
        patient: { data: patientRow, error: null },
        appointments: { data: [], count: 0, error: null },
      }
      answers[failing] = { data: null, error: { code: 'XX000' } }
      answerWith(answers)

      await expect(fetchPatientRecord('patient-id')).rejects.toEqual({
        code: 'XX000',
      })
    },
  )
})
