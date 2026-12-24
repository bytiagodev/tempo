import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAppointment, moveAppointment } from '@/lib/moveAppointmentRequest'
import { noPreference } from '@/lib/physiotherapistChoice'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/supabase', () => ({
  supabase: { rpc: vi.fn(), from: vi.fn() },
}))

const move = {
  appointmentId: 'own',
  expectedStart: '2026-12-21T10:00:00+00:00',
  expectedPhysiotherapistId: 'joana',
  appointmentStart: '2026-12-22T10:15:00.000Z',
  physiotherapistId: 'duarte',
}

const row = {
  id: 'own',
  starts_at: '2026-12-21T10:00:00+00:00',
  ends_at: '2026-12-21T11:00:00+00:00',
  status: 'cancelada',
  physiotherapist_id: 'joana',
  physiotherapists: { full_name: 'Joana Sarmento' },
  patients: { full_name: 'Maria Soares', phone: '910000001' },
  services: { name: 'Avaliação inicial' },
}

function answerAppointment(result) {
  const maybeSingle = vi.fn(async () => result)
  supabase.from.mockReturnValue({
    select: () => ({ eq: () => ({ maybeSingle }) }),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('fetchAppointment', () => {
  it('gives the appointment with its length in minutes', async () => {
    answerAppointment({ data: row, error: null })

    await expect(fetchAppointment('own')).resolves.toEqual({
      id: 'own',
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      durationMinutes: 60,
      status: 'cancelada',
      physiotherapistId: 'joana',
      physiotherapistName: 'Joana Sarmento',
      patientName: 'Maria Soares',
      patientPhone: '910000001',
      serviceName: 'Avaliação inicial',
    })
  })

  it('finds nothing for no, unknown or malformed ids', async () => {
    await expect(fetchAppointment(null)).resolves.toBeNull()

    answerAppointment({ data: null, error: null })
    await expect(fetchAppointment('own')).resolves.toBeNull()

    answerAppointment({ data: null, error: { code: '22P02' } })
    await expect(fetchAppointment('x')).resolves.toBeNull()
  })

  it('throws when the database cannot be read', async () => {
    answerAppointment({ data: null, error: { code: 'x', message: 'down' } })

    await expect(fetchAppointment('own')).rejects.toMatchObject({
      message: 'down',
    })
  })
})

describe('moveAppointment', () => {
  it('sends what was on screen and the new time', async () => {
    supabase.rpc.mockResolvedValue({ data: 'duarte', error: null })

    await expect(moveAppointment(move)).resolves.toEqual({
      outcome: 'moved',
      appointmentId: 'own',
      physiotherapistId: 'duarte',
      appointmentStart: move.appointmentStart,
    })
    expect(supabase.rpc).toHaveBeenCalledWith('move_appointment', {
      target_appointment_id: 'own',
      expected_start: move.expectedStart,
      expected_physiotherapist_id: 'joana',
      new_start: move.appointmentStart,
      requested_physiotherapist_id: 'duarte',
    })
  })

  it('asks for nobody in particular without preference', async () => {
    supabase.rpc.mockResolvedValue({ data: 'joana', error: null })
    await moveAppointment({ ...move, physiotherapistId: noPreference.id })

    expect(
      supabase.rpc.mock.calls[0][1].requested_physiotherapist_id,
    ).toBeNull()
  })

  it('brings the appointment as it is now when someone else changed it', async () => {
    supabase.rpc.mockResolvedValue({
      data: null,
      error: { message: 'status_changed' },
    })
    answerAppointment({ data: row, error: null })

    await expect(moveAppointment(move)).resolves.toMatchObject({
      outcome: 'status_changed',
      appointment: { status: 'cancelada' },
    })
  })

  it('does not read the appointment again for a time that is taken', async () => {
    supabase.rpc.mockResolvedValue({
      data: null,
      error: { message: 'slot_unavailable' },
    })

    await expect(moveAppointment(move)).resolves.toEqual({
      outcome: 'slot_unavailable',
    })
    expect(supabase.from).not.toHaveBeenCalled()
  })

  it('never looks like a move when it fails', async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: { message: 'x' } })
    await expect(moveAppointment(move)).resolves.toEqual({ outcome: 'failed' })

    supabase.rpc.mockResolvedValue({ data: null, error: { code: '42501' } })
    await expect(moveAppointment(move)).resolves.toEqual({
      outcome: 'access_refused',
    })

    supabase.rpc.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(moveAppointment(move)).resolves.toEqual({ outcome: 'failed' })
  })
})
