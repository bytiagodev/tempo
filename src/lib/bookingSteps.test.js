import { describe, expect, it } from 'vitest'
import { bookingPath, resolveBookingStep } from '@/lib/bookingSteps'

const assessment = { id: 'assessment', duration_minutes: 60 }
const session = { id: 'session', duration_minutes: 45 }
const joana = { id: 'joana', full_name: 'Joana Sarmento' }
const duarte = { id: 'duarte', full_name: 'Duarte Meireles' }

const shortDay = {
  physiotherapist_id: 'joana',
  starts_at: '2026-12-15T09:00:00+00:00',
  ends_at: '2026-12-15T09:45:00+00:00',
}
const longDay = {
  physiotherapist_id: 'joana',
  starts_at: '2026-12-16T09:00:00+00:00',
  ends_at: '2026-12-16T11:00:00+00:00',
}

function resolve(query, overrides) {
  return resolveBookingStep({
    searchParams: new URLSearchParams(query),
    services: [assessment, session],
    physiotherapists: [joana],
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
    expect(resolve(query)).toEqual({
      stepName: 'service',
      step: 1,
      stepCount: 4,
    })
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
          physiotherapist_id: 'joana',
          starts_at: '2026-07-07T08:00:00+00:00',
          ends_at: '2026-07-07T09:00:00+00:00',
        },
      ],
      now: new Date('2026-07-06T08:00:00Z'),
    })

    expect(resolved.slot).toBe('2026-07-07T08:00:00.000Z')
  })
})

describe('resolveBookingStep with one physiotherapist', () => {
  it.each([
    ['servico=session', 'day', 2],
    ['servico=session&dia=2026-12-16', 'time', 3],
    ['servico=session&dia=2026-12-16&hora=09:30', 'details', 4],
    [
      'servico=session&fisioterapeuta=qualquer&dia=2026-12-16&hora=09:30',
      'details',
      4,
    ],
    [
      'servico=session&fisioterapeuta=joana&dia=2026-12-16&hora=09:30',
      'details',
      4,
    ],
  ])(
    'has four steps and books with that one for %s',
    (query, stepName, step) => {
      const resolved = resolve(query)

      expect(resolved).toMatchObject({
        stepName,
        step,
        stepCount: 4,
        physiotherapist: joana,
      })
      expect(resolved.chosenPhysiotherapist).toBeUndefined()
      expect(resolved.unavailableChoice).toBeUndefined()
    },
  )

  it('never swaps the person who was chosen without saying so', () => {
    const resolved = resolve(
      'servico=session&fisioterapeuta=duarte&dia=2026-12-16&hora=09:30',
    )

    expect(resolved).toMatchObject({
      stepName: 'day',
      physiotherapist: joana,
      unavailableChoice: 'formerPhysiotherapist',
    })
  })

  it('has no free days when nobody takes bookings', () => {
    const resolved = resolve('servico=session', { physiotherapists: [] })

    expect(resolved).toMatchObject({ stepName: 'day', stepCount: 4 })
    expect(resolved.freeDays).toEqual([])
  })
})

describe('resolveBookingStep with several physiotherapists', () => {
  const duarteOnlyDay = {
    physiotherapist_id: 'duarte',
    starts_at: '2026-12-17T09:00:00+00:00',
    ends_at: '2026-12-17T11:00:00+00:00',
  }
  const duarteLateMorning = {
    physiotherapist_id: 'duarte',
    starts_at: '2026-12-16T10:00:00+00:00',
    ends_at: '2026-12-16T12:00:00+00:00',
  }

  function resolveSeveral(query, overrides) {
    return resolve(query, {
      physiotherapists: [joana, duarte],
      openIntervals: [shortDay, longDay, duarteLateMorning, duarteOnlyDay],
      ...overrides,
    })
  }

  it('counts five steps from the first one', () => {
    expect(resolveSeveral('')).toEqual({
      stepName: 'service',
      step: 1,
      stepCount: 5,
    })
  })

  it.each([
    ['is missing', 'servico=session'],
    ['is empty', 'servico=session&fisioterapeuta='],
  ])('asks who with no message when the choice %s', (_case, query) => {
    expect(resolveSeveral(query)).toMatchObject({
      stepName: 'physiotherapist',
      step: 2,
      stepCount: 5,
      service: session,
      unavailableChoice: undefined,
    })
  })

  it('asks who again, with a message, when the choice is not in the list', () => {
    expect(
      resolveSeveral(
        'servico=session&fisioterapeuta=former&dia=2026-12-16&hora=09:30',
      ),
    ).toMatchObject({
      stepName: 'physiotherapist',
      unavailableChoice: 'physiotherapist',
      requestedDay: '2026-12-16',
      requestedTime: '09:30',
    })
  })

  it.each([
    ['joana', ['2026-12-15', '2026-12-16']],
    ['duarte', ['2026-12-16', '2026-12-17']],
    ['qualquer', ['2026-12-15', '2026-12-16', '2026-12-17']],
  ])('lists the free days for %s', (choice, days) => {
    const resolved = resolveSeveral(`servico=session&fisioterapeuta=${choice}`)

    expect(resolved).toMatchObject({ stepName: 'day', step: 3, stepCount: 5 })
    expect(listDays(resolved)).toEqual(days)
  })

  it.each([
    ['joana', joana],
    ['duarte', duarte],
    ['qualquer', { id: 'qualquer', full_name: 'Sem preferência' }],
  ])('keeps the choice of %s up to the details', (choice, physiotherapist) => {
    expect(
      resolveSeveral(
        `servico=session&fisioterapeuta=${choice}&dia=2026-12-16&hora=10:00`,
      ),
    ).toMatchObject({
      stepName: 'details',
      step: 5,
      physiotherapist,
      chosenPhysiotherapist: physiotherapist,
    })
  })

  it('refuses a time only another physiotherapist has free', () => {
    expect(
      resolveSeveral(
        'servico=session&fisioterapeuta=duarte&dia=2026-12-16&hora=09:00',
      ),
    ).toMatchObject({ stepName: 'time', step: 4, unavailableChoice: 'time' })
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
        physiotherapistId: 'joana',
        lisbonDay: '2026-12-16',
        time: '09:30',
      }),
    ).toBe(
      '/marcar?servico=session&fisioterapeuta=joana&dia=2026-12-16&hora=09%3A30',
    )
  })
})
