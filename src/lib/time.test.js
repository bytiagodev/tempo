import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  addDaysToLisbonDay,
  formatLisbonDay,
  formatLisbonDayRange,
  formatLisbonDayWithYear,
  formatLisbonShortDay,
  formatLisbonTime,
  formatLisbonWeekdayName,
  lisbonClockStart,
  formatTimeOfDay,
  formatUpcomingLisbonDay,
  isLisbonDay,
  isTimeOfDay,
  lisbonDayOf,
  lisbonDayRange,
  lisbonInstant,
  lisbonWeekday,
} from '@/lib/time'

const millisecondsPerHour = 60 * 60 * 1000

function rangeAsIso(lisbonDay) {
  const { dayStart, dayEnd } = lisbonDayRange(lisbonDay)

  return [dayStart.toISOString(), dayEnd.toISOString()]
}

function rangeInHours(lisbonDay) {
  const { dayStart, dayEnd } = lisbonDayRange(lisbonDay)

  return (dayEnd - dayStart) / millisecondsPerHour
}

describe('lisbonDayOf', () => {
  it('gives the same day as UTC in winter', () => {
    expect(lisbonDayOf('2026-12-14T23:30:00Z')).toBe('2026-12-14')
  })

  it('moves a late summer evening in UTC to the next Lisbon day', () => {
    expect(lisbonDayOf('2026-07-14T22:59:59Z')).toBe('2026-07-14')
    expect(lisbonDayOf('2026-07-14T23:00:00Z')).toBe('2026-07-15')
  })

  it('accepts a Date and an ISO string with an offset', () => {
    expect(lisbonDayOf(new Date('2026-07-14T23:30:00Z'))).toBe('2026-07-15')
    expect(lisbonDayOf('2026-07-14T23:30:00+00:00')).toBe('2026-07-15')
    expect(lisbonDayOf('2026-07-15T08:00:00+09:00')).toBe('2026-07-15')
  })

  it('rolls over into a new month and year', () => {
    expect(lisbonDayOf('2026-08-31T23:00:00Z')).toBe('2026-09-01')
    expect(lisbonDayOf('2027-01-01T00:00:00Z')).toBe('2027-01-01')
  })
})

describe('addDaysToLisbonDay', () => {
  it('adds and subtracts calendar days', () => {
    expect(addDaysToLisbonDay('2026-12-14', 28)).toBe('2027-01-11')
    expect(addDaysToLisbonDay('2026-12-14', -14)).toBe('2026-11-30')
    expect(addDaysToLisbonDay('2026-12-14', 0)).toBe('2026-12-14')
  })

  it('rolls over months, years and leap days', () => {
    expect(addDaysToLisbonDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysToLisbonDay('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDaysToLisbonDay('2028-02-28', 1)).toBe('2028-02-29')
  })

  it('counts every day once across both clock changes', () => {
    expect(addDaysToLisbonDay('2026-03-28', 1)).toBe('2026-03-29')
    expect(addDaysToLisbonDay('2026-03-28', 2)).toBe('2026-03-30')
    expect(addDaysToLisbonDay('2026-10-24', 1)).toBe('2026-10-25')
    expect(addDaysToLisbonDay('2026-10-24', 2)).toBe('2026-10-26')
  })
})

describe('isLisbonDay', () => {
  it('accepts a real day written as year, month and day', () => {
    expect(isLisbonDay('2026-12-14')).toBe(true)
    expect(isLisbonDay('2028-02-29')).toBe(true)
  })

  it.each([null, '', 'ontem', '2026-2-3', '2026-02-30', '2026-13-01'])(
    'refuses %s',
    (text) => {
      expect(isLisbonDay(text)).toBe(false)
    },
  )
})

describe('isTimeOfDay', () => {
  it.each(['00:00', '09:30', '23:59'])('accepts %s', (text) => {
    expect(isTimeOfDay(text)).toBe(true)
  })

  it.each([null, '', 'abc', '9:30', '24:00', '12:60'])('refuses %s', (text) => {
    expect(isTimeOfDay(text)).toBe(false)
  })
})

describe('lisbonDayRange', () => {
  it('runs from midnight to midnight on an ordinary winter day', () => {
    expect(rangeAsIso('2026-12-14')).toEqual([
      '2026-12-14T00:00:00.000Z',
      '2026-12-15T00:00:00.000Z',
    ])
  })

  it('starts an hour earlier in UTC on an ordinary summer day', () => {
    expect(rangeAsIso('2026-07-15')).toEqual([
      '2026-07-14T23:00:00.000Z',
      '2026-07-15T23:00:00.000Z',
    ])
  })

  it('lasts 23 hours when the clocks go forward', () => {
    expect(rangeAsIso('2026-03-29')).toEqual([
      '2026-03-29T00:00:00.000Z',
      '2026-03-29T23:00:00.000Z',
    ])
    expect(rangeInHours('2026-03-29')).toBe(23)
  })

  it('lasts 25 hours when the clocks go back', () => {
    expect(rangeAsIso('2026-10-25')).toEqual([
      '2026-10-24T23:00:00.000Z',
      '2026-10-26T00:00:00.000Z',
    ])
    expect(rangeInHours('2026-10-25')).toBe(25)
  })

  it('leaves no gap or overlap between any two days of a year', () => {
    for (let dayCount = 0; dayCount < 365; dayCount += 1) {
      const lisbonDay = addDaysToLisbonDay('2026-01-01', dayCount)
      const { dayStart, dayEnd } = lisbonDayRange(lisbonDay)
      const nextDay = addDaysToLisbonDay(lisbonDay, 1)

      expect(lisbonDayOf(dayStart)).toBe(lisbonDay)
      expect(formatLisbonTime(dayStart)).toBe('00:00')
      expect(dayEnd).toEqual(lisbonDayRange(nextDay).dayStart)
    }
  })
})

describe('on a device in another time zone', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('keeps Lisbon midnight when the device skips midnight that night', () => {
    vi.stubEnv('TZ', 'Asia/Beirut')

    expect(new Date(2026, 2, 29).getHours()).toBe(1)
    expect(rangeAsIso('2026-03-29')).toEqual([
      '2026-03-29T00:00:00.000Z',
      '2026-03-29T23:00:00.000Z',
    ])
    expect(formatLisbonDay('2026-03-29')).toBe('domingo, 29 de março')
  })
})

describe('formatLisbonTime', () => {
  it('shows Lisbon time in winter and in summer', () => {
    expect(formatLisbonTime('2026-12-14T14:30:00Z')).toBe('14:30')
    expect(formatLisbonTime('2026-07-15T13:30:00Z')).toBe('14:30')
  })

  it('jumps from 00:59 to 02:00 when the clocks go forward', () => {
    expect(formatLisbonTime('2026-03-29T00:59:00Z')).toBe('00:59')
    expect(formatLisbonTime('2026-03-29T01:00:00Z')).toBe('02:00')
  })

  it('falls from 01:59 to 01:00 when the clocks go back', () => {
    expect(formatLisbonTime('2026-10-25T00:59:00Z')).toBe('01:59')
    expect(formatLisbonTime('2026-10-25T01:00:00Z')).toBe('01:00')
  })

  it('shows the same time for both instants of the repeated hour', () => {
    expect(formatLisbonTime('2026-10-25T00:30:00Z')).toBe('01:30')
    expect(formatLisbonTime('2026-10-25T01:30:00Z')).toBe('01:30')
  })
})

describe('formatTimeOfDay', () => {
  it('writes the hour with two digits, as the free times do', () => {
    expect(formatTimeOfDay('9:00')).toBe('09:00')
    expect(formatTimeOfDay('14:30')).toBe('14:30')
  })
})

describe('formatLisbonDay', () => {
  it('writes the weekday, day and month in European Portuguese', () => {
    expect(formatLisbonDay('2026-12-14')).toBe('segunda-feira, 14 de dezembro')
    expect(formatLisbonDay('2027-01-01')).toBe('sexta-feira, 1 de janeiro')
    expect(formatLisbonDay('2026-03-03')).toBe('terça-feira, 3 de março')
    expect(formatLisbonDay('2026-12-19')).toBe('sábado, 19 de dezembro')
  })

  it('names the clock change days correctly', () => {
    expect(formatLisbonDay('2026-03-29')).toBe('domingo, 29 de março')
    expect(formatLisbonDay('2026-10-25')).toBe('domingo, 25 de outubro')
  })
})

describe('formatUpcomingLisbonDay', () => {
  const sundayMorning = '2026-12-13T10:00:00Z'

  it('names today and tomorrow', () => {
    expect(formatUpcomingLisbonDay('2026-12-13', sundayMorning)).toBe('hoje')
    expect(formatUpcomingLisbonDay('2026-12-14', sundayMorning)).toBe('amanhã')
  })

  it('names the weekday only while it cannot be mistaken for today', () => {
    expect(formatUpcomingLisbonDay('2026-12-15', sundayMorning)).toBe('terça')
    expect(formatUpcomingLisbonDay('2026-12-19', sundayMorning)).toBe('sábado')
    expect(formatUpcomingLisbonDay('2026-12-20', sundayMorning)).toBe(
      '20 de dezembro',
    )
  })

  it('writes the date of a later day, across the year', () => {
    expect(formatUpcomingLisbonDay('2027-01-05', sundayMorning)).toBe(
      '5 de janeiro',
    )
  })

  it('counts days in Lisbon, not in UTC', () => {
    const justAfterMidnightInLisbon = '2026-07-14T23:30:00Z'

    expect(
      formatUpcomingLisbonDay('2026-07-15', justAfterMidnightInLisbon),
    ).toBe('hoje')
  })
})

describe('lisbonWeekday', () => {
  it('numbers Monday 1 and Sunday 7', () => {
    expect(lisbonWeekday('2026-12-21')).toBe(1)
    expect(lisbonWeekday('2026-12-27')).toBe(7)
  })
})

describe('lisbonInstant', () => {
  it.each([
    ['2026-12-18', '09:00:00', '2026-12-18T09:00:00.000Z'],
    ['2026-07-14', '09:00:00', '2026-07-14T08:00:00.000Z'],
    ['2026-03-29', '09:00:00', '2026-03-29T08:00:00.000Z'],
    ['2026-03-28', '09:00:00', '2026-03-28T09:00:00.000Z'],
    ['2026-10-25', '09:00:00', '2026-10-25T09:00:00.000Z'],
    ['2026-10-24', '09:00:00', '2026-10-24T08:00:00.000Z'],
    ['2026-12-18', '24:00:00', '2026-12-19T00:00:00.000Z'],
  ])('reads %s %s as Lisbon wall clock time', (day, timeOfDay, expected) => {
    expect(lisbonInstant(day, timeOfDay).toISOString()).toBe(expected)
  })
})

describe('formatLisbonDayWithYear', () => {
  it('adds the year', () => {
    expect(formatLisbonDayWithYear('2027-01-01')).toBe(
      'sexta-feira, 1 de janeiro de 2027',
    )
  })
})

describe('lisbonClockStart', () => {
  it('is Lisbon midnight on an ordinary day', () => {
    expect(new Date(lisbonClockStart('2026-07-15')).toISOString()).toBe(
      '2026-07-14T23:00:00.000Z',
    )
  })

  it.each([
    ['2026-03-29', '2026-03-28T23:00:00.000Z'],
    ['2026-10-25', '2026-10-25T00:00:00.000Z'],
  ])(
    'counts the day hours of %s from the clock after the change',
    (day, at) => {
      expect(new Date(lisbonClockStart(day)).toISOString()).toBe(at)
    },
  )
})

describe('short forms of a day', () => {
  it('names the weekday without feira and shortens the month', () => {
    expect(formatLisbonWeekdayName('2026-12-28')).toBe('segunda')
    expect(formatLisbonWeekdayName('2027-01-02')).toBe('sábado')
    expect(formatLisbonShortDay('2026-12-28')).toBe('28 dez')
  })
})

describe('formatLisbonDayRange', () => {
  const today = '2026-12-23'

  it.each([
    ['2026-12-14', '2026-12-19', '14 a 19 de dezembro'],
    ['2026-11-30', '2026-12-05', '30 de novembro a 5 de dezembro'],
    ['2027-01-04', '2027-01-09', '4 a 9 de janeiro de 2027'],
    [
      '2026-12-28',
      '2027-01-02',
      '28 de dezembro de 2026 a 2 de janeiro de 2027',
    ],
  ])('writes %s to %s', (firstDay, lastDay, text) => {
    expect(formatLisbonDayRange(firstDay, lastDay, today)).toBe(text)
  })
})
