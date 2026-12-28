import { describe, expect, it } from 'vitest'
import {
  findFirstError,
  periodErrors,
  suggestPeriod,
  timeChoices,
  toPeriodRows,
  toWeek,
  weekErrors,
} from '@/lib/workingHours'

const period = (startsAt, endsAt) => ({ startsAt, endsAt })
const quarters = 'Escolha horas de 15 em 15 minutos.'
const endFirst = 'A hora de fim tem de ser depois da hora de início.'
const overlap =
  'Este período sobrepõe-se a outro do mesmo dia ou começa quando ele acaba.'

const rows = [
  { weekday: 1, starts_at: '14:30:00', ends_at: '19:30:00' },
  { weekday: 1, starts_at: '09:00:00', ends_at: '13:00:00' },
  { weekday: 6, starts_at: '09:00:00', ends_at: '13:00:00' },
]

describe('toWeek', () => {
  it('gives every weekday its periods in time order, without seconds', () => {
    const week = toWeek(rows)

    expect(Object.keys(week)).toEqual(['1', '2', '3', '4', '5', '6', '7'])
    expect(week[1]).toEqual([
      period('09:00', '13:00'),
      period('14:30', '19:30'),
    ])
    expect(week[2]).toEqual([])
  })

  it('goes back to the rows the database reads', () => {
    expect(toPeriodRows(toWeek(rows))).toEqual([
      { weekday: 1, starts_at: '09:00', ends_at: '13:00' },
      { weekday: 1, starts_at: '14:30', ends_at: '19:30' },
      { weekday: 6, starts_at: '09:00', ends_at: '13:00' },
    ])
  })

  it('sends an empty week as no rows', () => {
    expect(toPeriodRows(toWeek([]))).toEqual([])
  })
})

describe('timeChoices', () => {
  it('covers the day in quarter hours', () => {
    expect(timeChoices).toHaveLength(96)
    expect(timeChoices.slice(0, 2)).toEqual(['00:00', '00:15'])
    expect(timeChoices.at(-1)).toBe('23:45')
  })
})

describe('suggestPeriod', () => {
  it('starts an empty day with a morning', () => {
    expect(suggestPeriod([])).toEqual(period('09:00', '13:00'))
  })

  it('leaves an hour of break after the last period', () => {
    expect(suggestPeriod([period('09:00', '13:00')])).toEqual(
      period('14:00', '18:00'),
    )
  })

  it('stays inside the day', () => {
    expect(suggestPeriod([period('09:00', '21:00')])).toEqual(
      period('22:00', '23:45'),
    )
    expect(suggestPeriod([period('09:00', '23:45')])).toEqual(
      period('23:00', '23:45'),
    )
  })
})

describe('periodErrors', () => {
  it('accepts periods with a gap between them', () => {
    expect(
      periodErrors([period('09:00', '13:00'), period('13:15', '19:30')]),
    ).toEqual([undefined, undefined])
  })

  it.each([
    ['09:10', '13:00'],
    ['09:00', '13:05'],
  ])('asks for quarter hours in %s to %s', (startsAt, endsAt) => {
    expect(periodErrors([period(startsAt, endsAt)])).toEqual([quarters])
  })

  it.each([
    ['13:00', '09:00'],
    ['09:00', '09:00'],
  ])('refuses %s to %s', (startsAt, endsAt) => {
    expect(periodErrors([period(startsAt, endsAt)])).toEqual([endFirst])
  })

  it.each([
    ['overlap', period('12:45', '18:00')],
    ['touch', period('13:00', '18:00')],
    ['sit inside another', period('10:00', '11:00')],
    ['repeat another', period('09:00', '13:00')],
  ])('marks the later of two periods that %s', (_, later) => {
    expect(periodErrors([period('09:00', '13:00'), later])).toEqual([
      undefined,
      overlap,
    ])
  })

  it('marks the one that starts later, however they are listed', () => {
    expect(
      periodErrors([period('12:00', '18:00'), period('09:00', '13:00')]),
    ).toEqual([overlap, undefined])
  })

  it('does not blame a period for one that is already wrong', () => {
    expect(
      periodErrors([period('13:00', '09:00'), period('13:00', '18:00')]),
    ).toEqual([endFirst, undefined])
  })
})

describe('findFirstError', () => {
  it('finds nothing in a good week', () => {
    expect(findFirstError(weekErrors(toWeek(rows)))).toBeNull()
  })

  it('points at the first day and period with a problem', () => {
    const week = toWeek(rows)
    week[6] = [...week[6], period('10:00', '11:00')]

    expect(findFirstError(weekErrors(week))).toEqual({
      weekday: 6,
      position: 1,
    })
  })
})
