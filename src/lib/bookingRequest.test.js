import { beforeEach, describe, expect, it, vi } from 'vitest'
import { bookAppointment } from '@/lib/bookingRequest'
import { shouldReloadBooking } from '@/lib/bookingRevalidation'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/supabase', () => ({ supabase: { rpc: vi.fn() } }))

const service = { id: 'session', name: 'Sessão de fisioterapia' }
const appointmentStart = '2026-12-16T09:00:00.000Z'
const request = {
  service,
  physiotherapistId: 'joana',
  appointmentStart,
  fullName: 'Ana Exemplo',
  phone: '912345678',
  honeypot: '',
}

function answerWith(result) {
  const single = vi.fn().mockResolvedValue(result)
  supabase.rpc.mockReturnValue({ single })
}

function refuseWith(message) {
  answerWith({ data: null, error: { message } })
}

describe('bookAppointment', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('books once and returns the reference and the name', async () => {
    answerWith({
      data: { reference: 'TP-AB12', physiotherapist_name: 'Joana Sarmento' },
      error: null,
    })

    await expect(bookAppointment(request)).resolves.toEqual({
      outcome: 'booked',
      reference: 'TP-AB12',
      physiotherapistName: 'Joana Sarmento',
      service,
      physiotherapistId: 'joana',
      appointmentStart,
    })
    expect(supabase.rpc).toHaveBeenCalledExactlyOnceWith(
      'book_with_physiotherapist',
      {
        requested_service_id: 'session',
        requested_physiotherapist_id: 'joana',
        appointment_start: appointmentStart,
        patient_full_name: 'Ana Exemplo',
        patient_phone: '912345678',
        honeypot: '',
      },
    )
  })

  it('asks for no one in particular without a preference', async () => {
    answerWith({
      data: { reference: 'TP-AB12', physiotherapist_name: 'Duarte Meireles' },
      error: null,
    })

    const result = await bookAppointment({
      ...request,
      physiotherapistId: 'qualquer',
    })

    expect(result.physiotherapistId).toBe('qualquer')
    expect(result.physiotherapistName).toBe('Duarte Meireles')
    expect(supabase.rpc).toHaveBeenCalledExactlyOnceWith(
      'book_with_physiotherapist',
      expect.objectContaining({ requested_physiotherapist_id: null }),
    )
  })

  it.each([
    ['slot_unavailable', 'slot_unavailable'],
    ['service_unavailable', 'service_unavailable'],
    ['physiotherapist_unavailable', 'physiotherapist_unavailable'],
    ['too_many_bookings', 'too_many_bookings'],
    ['invalid_details', 'failed'],
    ['booking_refused', 'failed'],
    ['booking_failed', 'failed'],
    ['TypeError: Failed to fetch', 'failed'],
  ])('reports %s as %s', async (message, outcome) => {
    refuseWith(message)

    await expect(bookAppointment(request)).resolves.toEqual({
      outcome,
      service,
      physiotherapistId: 'joana',
      appointmentStart,
    })
  })
})

describe('shouldReloadBooking', () => {
  it.each([
    ['booked', false],
    ['too_many_bookings', false],
    ['failed', false],
    ['slot_unavailable', true],
    ['service_unavailable', true],
    ['physiotherapist_unavailable', true],
  ])('after %s is %s', (outcome, expected) => {
    expect(
      shouldReloadBooking({
        actionResult: { outcome },
        defaultShouldRevalidate: true,
      }),
    ).toBe(expected)
  })

  it('leaves ordinary navigation to the router', () => {
    expect(shouldReloadBooking({ defaultShouldRevalidate: true })).toBe(true)
    expect(shouldReloadBooking({ defaultShouldRevalidate: false })).toBe(false)
  })
})
