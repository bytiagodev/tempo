import { describe, expect, it } from 'vitest'
import { comparePackWithSingleSessions, services } from '@/lib/services'

const [assessment, session, pack] = services

describe('comparePackWithSingleSessions', () => {
  it('compares the pack with sessions of the same length', () => {
    expect(comparePackWithSingleSessions(pack, services)).toEqual({
      sessionPriceCents: 3200,
      savingCents: 3000,
    })
  })

  it('has nothing to compare for a single appointment', () => {
    expect(comparePackWithSingleSessions(assessment, services)).toBeNull()
    expect(comparePackWithSingleSessions(session, services)).toBeNull()
  })

  it('claims no saving once the pack stops being cheaper', () => {
    const cheaperSession = { ...session, price_cents: 3200 }

    expect(
      comparePackWithSingleSessions(pack, [assessment, cheaperSession, pack]),
    ).toBeNull()
  })

  it('claims no saving without a single session to compare with', () => {
    expect(comparePackWithSingleSessions(pack, [assessment, pack])).toBeNull()
  })
})
