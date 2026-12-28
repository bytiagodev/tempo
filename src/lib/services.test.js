import { describe, expect, it } from 'vitest'
import {
  assessmentServiceId,
  comparePackWithSingleSessions,
  offersAssessment,
  offersPack,
} from '@/lib/services'

const assessment = {
  name: 'Avaliação inicial',
  duration_minutes: 60,
  session_count: 1,
  price_cents: 4500,
}
const session = {
  name: 'Sessão de fisioterapia',
  duration_minutes: 45,
  session_count: 1,
  price_cents: 3500,
}
const pack = {
  name: 'Pack de 10 sessões',
  duration_minutes: 45,
  session_count: 10,
  price_cents: 32000,
}
const services = [assessment, session, pack]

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

  it('never compares the pack with the assessment, whatever its length', () => {
    const shortAssessment = {
      ...assessment,
      id: assessmentServiceId,
      duration_minutes: 45,
    }

    expect(
      comparePackWithSingleSessions(pack, [shortAssessment, pack]),
    ).toBeNull()
    expect(
      comparePackWithSingleSessions(pack, [shortAssessment, session, pack]),
    ).toEqual({ sessionPriceCents: 3200, savingCents: 3000 })
  })
})

it('says whether the assessment and a pack are among the services', () => {
  expect(offersAssessment([{ id: assessmentServiceId }])).toBe(true)
  expect(offersAssessment([session, pack])).toBe(false)
  expect(offersPack([session, pack])).toBe(true)
  expect(offersPack([assessment, session])).toBe(false)
})
