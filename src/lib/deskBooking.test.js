import { describe, expect, it } from 'vitest'
import {
  appointmentEnd,
  closestDeskDay,
  deskPhysiotherapistChoices,
  findDeskTimes,
  firstPhysiotherapistChoiceId,
  isSearchable,
  lastDayToLoad,
  patientFieldFor,
} from '@/lib/deskBooking'
import { noPreference } from '@/lib/physiotherapistChoice'

const now = new Date('2026-12-18T10:00:00Z')
const joana = { id: 'joana', full_name: 'Joana Sarmento' }
const duarte = { id: 'duarte', full_name: 'Duarte Meireles' }
const session = { id: 'sessao', duration_minutes: 45 }

function interval(physiotherapistId, startsAt, endsAt) {
  return {
    physiotherapist_id: physiotherapistId,
    starts_at: startsAt,
    ends_at: endsAt,
  }
}

describe('the days', () => {
  it('stay between today and 180 days ahead', () => {
    expect(closestDeskDay('2026-12-01', now)).toBe('2026-12-18')
    expect(closestDeskDay('2027-01-05', now)).toBe('2027-01-05')
    expect(closestDeskDay('2028-01-01', now)).toBe('2027-06-16')
  })

  it('load fourteen at once, up to the last one', () => {
    expect(lastDayToLoad('2026-12-18', now)).toBe('2026-12-31')
    expect(lastDayToLoad('2027-06-10', now)).toBe('2027-06-16')
  })
})

describe('the physiotherapists', () => {
  it('start with no preference, or with the one asked for', () => {
    expect(deskPhysiotherapistChoices([joana, duarte])).toEqual([
      noPreference,
      joana,
      duarte,
    ])
    expect(firstPhysiotherapistChoiceId([joana, duarte], 'duarte')).toBe(
      'duarte',
    )
    expect(firstPhysiotherapistChoiceId([joana, duarte], 'outra')).toBe(
      noPreference.id,
    )
  })

  it('offer no choice with only one', () => {
    expect(deskPhysiotherapistChoices([joana])).toEqual([joana])
    expect(firstPhysiotherapistChoiceId([joana], null)).toBe('joana')
  })
})

describe('findDeskTimes', () => {
  const rows = {
    physiotherapists: [joana, duarte],
    openIntervals: [
      interval('joana', '2026-12-18T15:00:00Z', '2026-12-18T16:00:00Z'),
      interval('duarte', '2026-12-18T15:30:00Z', '2026-12-18T16:30:00Z'),
      interval('duarte', '2026-12-21T09:00:00Z', '2026-12-21T09:45:00Z'),
    ],
    busyIntervals: [
      interval('joana', '2026-12-18T15:00:00Z', '2026-12-18T15:15:00Z'),
    ],
  }
  const timesOf = (physiotherapist, lisbonDay) =>
    findDeskTimes({ service: session, physiotherapist, rows, lisbonDay, now })

  it('gives the free times of the day and the next day with some', () => {
    expect(timesOf(joana, '2026-12-18')).toEqual({
      slots: ['2026-12-18T15:15:00.000Z'],
      nextFreeDay: null,
    })
    expect(timesOf(duarte, '2026-12-19')).toEqual({
      slots: [],
      nextFreeDay: '2026-12-21',
    })
  })

  it('joins everyone without a preference', () => {
    expect(timesOf(noPreference, '2026-12-18')).toEqual({
      slots: [
        '2026-12-18T15:15:00.000Z',
        '2026-12-18T15:30:00.000Z',
        '2026-12-18T15:45:00.000Z',
      ],
      nextFreeDay: '2026-12-21',
    })
  })
})

describe('appointmentEnd', () => {
  it('adds the length of the service', () => {
    expect(appointmentEnd('2026-12-18T15:15:00.000Z', session)).toBe(
      Date.parse('2026-12-18T16:00:00Z'),
    )
  })
})

describe('the patient search', () => {
  it('needs three characters, not counting spaces', () => {
    expect(isSearchable('An ')).toBe(false)
    expect(isSearchable('9 1')).toBe(false)
    expect(isSearchable('Ana')).toBe(true)
  })

  it('knows a phone from a name', () => {
    expect(patientFieldFor('+351 910 000 001')).toBe('phone')
    expect(patientFieldFor('Ana Lima')).toBe('fullName')
  })
})
