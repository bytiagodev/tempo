import { describe, expect, it } from 'vitest'
import {
  asksForFreshTimes,
  deskBookingRefusalText,
  readDeskBookingOutcome,
} from '@/lib/deskBookingOutcome'

const refusals = [
  'slot_unavailable',
  'service_unavailable',
  'physiotherapist_unavailable',
  'patient_exists',
  'patient_not_found',
  'patient_already_booked',
  'invalid_details',
]
const failedText = deskBookingRefusalText('failed')

describe('the outcome of a desk booking', () => {
  it('is booked only without an error', () => {
    expect(readDeskBookingOutcome(null)).toBe('booked')
  })

  it.each(refusals)('knows %s, with its own text and fresh times', (name) => {
    expect(readDeskBookingOutcome({ code: 'P0001', message: name })).toBe(name)
    expect(deskBookingRefusalText(name)).not.toBe(failedText)
    expect(asksForFreshTimes(name)).toBe(true)
  })

  it('knows when the access ended', () => {
    expect(
      readDeskBookingOutcome({ code: '42501', message: 'staff_only' }),
    ).toBe('access_refused')
  })

  it.each([
    { code: 'XX000', message: 'booking_failed' },
    { code: 'PGRST202', message: 'Could not find the function' },
    { message: 'TypeError: Failed to fetch' },
  ])('takes anything else as a failure', (error) => {
    expect(readDeskBookingOutcome(error)).toBe('failed')
    expect(asksForFreshTimes('failed')).toBe(false)
  })
})
