import { describe, expect, it } from 'vitest'
import {
  offersCurrentValues,
  readServiceOutcome,
  serviceRefusalText,
} from '@/lib/serviceOutcome'
import { failedSaveText } from '@/lib/warnedSaveOutcome'

const refusal = (message, code = 'P0001') => ({
  data: null,
  error: { message, code },
})

describe('readServiceOutcome', () => {
  it('reads a saved service', () => {
    expect(readServiceOutcome({ data: { saved: true }, error: null })).toEqual({
      outcome: 'saved',
    })
  })

  it.each([
    'service_changed',
    'service_not_found',
    'last_bookable_service',
    'price_out_of_range',
    'invalid_duration',
    'invalid_details',
  ])('keeps the refusal %s', (message) => {
    expect(readServiceOutcome(refusal(message))).toEqual({ outcome: message })
    expect(serviceRefusalText(message)).not.toBe(failedSaveText)
  })

  it('tells a refusal of access apart', () => {
    expect(readServiceOutcome(refusal('admin_only', '42501'))).toEqual({
      outcome: 'access_refused',
    })
  })

  it('counts anything else as a failure', () => {
    expect(readServiceOutcome(refusal('boom', 'XX000'))).toEqual({
      outcome: 'failed',
    })
  })
})

it('offers the current values only when they may differ', () => {
  expect(offersCurrentValues('service_changed')).toBe(true)
  expect(offersCurrentValues('last_bookable_service')).toBe(true)
  expect(offersCurrentValues('failed')).toBe(false)
})
