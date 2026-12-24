import { beforeEach, describe, expect, it, vi } from 'vitest'
import { bookFromDesk, searchPatients } from '@/lib/deskBookingRequest'
import { noPreference } from '@/lib/physiotherapistChoice'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/supabase', () => ({
  supabase: { rpc: vi.fn(), from: vi.fn() },
}))

const booking = {
  serviceId: 'sessao',
  physiotherapistId: 'joana',
  appointmentStart: '2026-12-21T09:15:00.000Z',
  patient: { id: 'maria' },
}

function answerWith(result) {
  supabase.rpc.mockReturnValue({ single: async () => result })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('searchPatients', () => {
  it('sends the text as typed and gives the patients back', async () => {
    const patients = [{ id: 'a' }]
    supabase.rpc.mockResolvedValue({ data: patients, error: null })

    await expect(searchPatients('Ana %')).resolves.toEqual({
      outcome: 'patients_found',
      patients,
    })
    expect(supabase.rpc).toHaveBeenCalledWith('search_patients', {
      search_text: 'Ana %',
    })
  })

  it('never looks like an empty list when it fails', async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: { message: 'x' } })
    await expect(searchPatients('Ana')).resolves.toEqual({ outcome: 'failed' })

    supabase.rpc.mockResolvedValue({ data: null, error: { code: '42501' } })
    await expect(searchPatients('Ana')).resolves.toEqual({
      outcome: 'access_refused',
    })

    supabase.rpc.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(searchPatients('Ana')).resolves.toEqual({ outcome: 'failed' })
  })
})

describe('bookFromDesk', () => {
  it('books for an existing patient', async () => {
    answerWith({
      data: { appointment_id: 'nova', physiotherapist_id: 'joana' },
      error: null,
    })

    await expect(bookFromDesk(booking)).resolves.toEqual({
      outcome: 'booked',
      appointmentId: 'nova',
      physiotherapistId: 'joana',
      appointmentStart: booking.appointmentStart,
    })
    expect(supabase.rpc).toHaveBeenCalledWith('book_from_desk', {
      requested_service_id: 'sessao',
      requested_physiotherapist_id: 'joana',
      appointment_start: booking.appointmentStart,
      existing_patient_id: 'maria',
      new_patient_full_name: null,
      new_patient_phone: null,
      new_patient_email: null,
    })
  })

  it('sends a new patient and no physiotherapist without a preference', async () => {
    answerWith({ data: null, error: { message: 'slot_unavailable' } })

    await expect(
      bookFromDesk({
        ...booking,
        physiotherapistId: noPreference.id,
        patient: { fullName: 'Ana Lima', phone: '910000001' },
      }),
    ).resolves.toEqual({ outcome: 'slot_unavailable' })
    expect(supabase.rpc).toHaveBeenCalledWith(
      'book_from_desk',
      expect.objectContaining({
        requested_physiotherapist_id: null,
        existing_patient_id: null,
        new_patient_full_name: 'Ana Lima',
        new_patient_phone: '910000001',
        new_patient_email: null,
      }),
    )
  })

  it('brings the patient that already exists', async () => {
    const patient = { id: 'maria', full_name: 'Maria', phone: '910000001' }
    const query = {
      select: vi.fn(() => query),
      eq: vi.fn(() => query),
      single: vi.fn(async () => ({ data: patient, error: null })),
    }
    supabase.from.mockReturnValue(query)
    answerWith({
      data: null,
      error: { message: 'patient_exists', details: 'maria' },
    })

    await expect(bookFromDesk(booking)).resolves.toEqual({
      outcome: 'patient_exists',
      patient,
    })
    expect(query.eq).toHaveBeenCalledWith('id', 'maria')
  })

  it('takes a lost connection as a failure', async () => {
    supabase.rpc.mockReturnValue({
      single: () => Promise.reject(new TypeError('Failed to fetch')),
    })

    await expect(bookFromDesk(booking)).resolves.toEqual({ outcome: 'failed' })
  })
})
