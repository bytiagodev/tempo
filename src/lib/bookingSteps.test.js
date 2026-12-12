import { describe, expect, it } from 'vitest'
import { bookingPath, resolveBookingStep } from '@/lib/bookingSteps'

const assessment = { id: 'assessment', duration_minutes: 60 }
const session = { id: 'session', duration_minutes: 45 }

const shortDay = {
  starts_at: '2026-12-15T09:00:00+00:00',
  ends_at: '2026-12-15T09:45:00+00:00',
}
const longDay = {
  starts_at: '2026-12-16T09:00:00+00:00',
  ends_at: '2026-12-16T11:00:00+00:00',
}

function resolve(query, overrides) {
  return resolveBookingStep({
    searchParams: new URLSearchParams(query),
    services: [assessment, session],
    openIntervals: [shortDay, longDay],
    busyIntervals: [],
    now: new Date('2026-12-14T08:00:00Z'),
    ...overrides,
  })
}

function listDays({ freeDays }) {
  return freeDays.map(({ lisbonDay }) => lisbonDay)
}

describe('resolveBookingStep', () => {
  it.each([
    ['nothing is chosen', ''],
    ['the service is unknown', 'servico=pack'],
    ['the service is empty', 'servico='],
    ['only a day and a time are given', 'dia=2026-12-16&hora=09:00'],
    ['the service is unknown', 'servico=x&dia=2026-12-16&hora=09:00'],
  ])('asks for the service when %s', (_case, query) => {
    expect(resolve(query)).toEqual({ step: 1 })
  })

  it.each([
    ['is missing', 'servico=session'],
    ['is past', 'servico=session&dia=2026-12-01'],
    ['is closed', 'servico=session&dia=2026-12-20'],
    ['is beyond the window', 'servico=session&dia=2027-03-01'],
    ['is not a date', 'servico=session&dia=amanha'],
    ['does not exist', 'servico=session&dia=2026-02-30'],
    ['is missing but a time is given', 'servico=session&hora=09:00'],
    ['is too short for the service', 'servico=assessment&dia=2026-12-15'],
  ])('asks for the day when it %s', (_case, query) => {
    const resolved = resolve(query)

    expect(resolved.step).toBe(2)
    expect(resolved.day).toBeUndefined()
    expect(resolved.slot).toBeUndefined()
  })

  it('asks for the day again once it has no free time left', () => {
    const resolved = resolve('servico=session&dia=2026-12-15', {
      busyIntervals: [shortDay],
    })

    expect(resolved.step).toBe(2)
    expect(listDays(resolved)).toEqual(['2026-12-16'])
  })

  it('lists only the days where the length of the service fits', () => {
    expect(listDays(resolve('servico=session'))).toEqual([
      '2026-12-15',
      '2026-12-16',
    ])
    expect(listDays(resolve('servico=assessment'))).toEqual(['2026-12-16'])
  })

  it.each([
    ['is missing', ''],
    ['is taken', '&hora=12:00'],
    ['is off the grid', '&hora=09:15'],
    ['is not a time', '&hora=cedo'],
  ])('asks for the time when it %s', (_case, timeQuery) => {
    const resolved = resolve(`servico=session&dia=2026-12-16${timeQuery}`)

    expect(resolved.step).toBe(3)
    expect(resolved.day.lisbonDay).toBe('2026-12-16')
    expect(resolved.slot).toBeUndefined()
  })

  it.each([
    ['a time that is taken', '&dia=2026-12-16&hora=12:00', 3, 'time'],
    ['a time off the grid', '&dia=2026-12-16&hora=09:15', 3, 'time'],
    ['a day in the past', '&dia=2026-12-01', 2, 'day'],
    ['a closed day', '&dia=2026-12-20&hora=09:00', 2, 'day'],
    ['a day beyond the window', '&dia=2027-03-01', 2, 'day'],
  ])('says the choice is unavailable for %s', (_case, query, step, choice) => {
    const resolved = resolve(`servico=session${query}`)

    expect(resolved.step).toBe(step)
    expect(resolved.unavailableChoice).toBe(choice)
  })

  it('says the day is unavailable once it has no free time left', () => {
    const resolved = resolve('servico=session&dia=2026-12-15&hora=09:00', {
      busyIntervals: [shortDay],
    })

    expect(resolved.unavailableChoice).toBe('day')
  })

  it.each([
    ['nothing is chosen', ''],
    ['the service is unknown', 'servico=x&dia=2026-12-01&hora=12:00'],
    ['no day is given', 'servico=session&hora=09:00'],
    ['the day is not a date', 'servico=session&dia=ontem'],
    ['the day does not exist', 'servico=session&dia=2026-02-30'],
    ['no time is given', 'servico=session&dia=2026-12-16'],
    ['the time is not a time', 'servico=session&dia=2026-12-16&hora=abc'],
    ['every choice is free', 'servico=session&dia=2026-12-16&hora=09:30'],
  ])('reports nothing unavailable when %s', (_case, query) => {
    expect(resolve(query).unavailableChoice).toBeUndefined()
  })

  it('moves on to the patient details when every choice is still free', () => {
    const resolved = resolve('servico=session&dia=2026-12-16&hora=09:30')

    expect(resolved.step).toBe(4)
    expect(resolved.service).toBe(session)
    expect(resolved.slot).toBe('2026-12-16T09:30:00.000Z')
  })

  it('reads the time as Lisbon time in summer', () => {
    const resolved = resolve('servico=session&dia=2026-07-07&hora=09:00', {
      openIntervals: [
        {
          starts_at: '2026-07-07T08:00:00+00:00',
          ends_at: '2026-07-07T09:00:00+00:00',
        },
      ],
      now: new Date('2026-07-06T08:00:00Z'),
    })

    expect(resolved.slot).toBe('2026-07-07T08:00:00.000Z')
  })
})

describe('bookingPath', () => {
  it('starts with no choices', () => {
    expect(bookingPath()).toBe('/marcar')
  })

  it('carries each choice in the query string', () => {
    expect(bookingPath({ serviceId: 'session' })).toBe(
      '/marcar?servico=session',
    )
    expect(
      bookingPath({
        serviceId: 'session',
        lisbonDay: '2026-12-16',
        time: '09:30',
      }),
    ).toBe('/marcar?servico=session&dia=2026-12-16&hora=09%3A30')
  })
})
