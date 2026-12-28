import { describe, expect, it } from 'vitest'
import {
  formatOpeningPeriods,
  openingHoursPlaceholder,
  toOpeningHours,
} from '@/lib/openingHours'

const morning = ['09:00:00', '13:00:00']
const afternoon = ['14:30:00', '19:30:00']

function rowsFor(weekdays, ...periods) {
  return weekdays.flatMap((weekday) =>
    periods.map(([starts_at, ends_at]) => ({ weekday, starts_at, ends_at })),
  )
}

function describeHours(rows) {
  return toOpeningHours(rows).map(
    ({ days, periods }) => `${days}: ${formatOpeningPeriods(periods)}`,
  )
}

describe('formatOpeningPeriods', () => {
  it('joins the morning and the afternoon', () => {
    const periods = [
      { opens: '9:00', closes: '13:00' },
      { opens: '14:30', closes: '19:30' },
    ]

    expect(formatOpeningPeriods(periods)).toBe('09:00–13:00 e 14:30–19:30')
  })

  it('lists three periods with a comma, and "e" before the last one', () => {
    const periods = [
      { opens: '9:00', closes: '13:00' },
      { opens: '14:00', closes: '16:00' },
      { opens: '17:00', closes: '20:00' },
    ]

    expect(formatOpeningPeriods(periods)).toBe(
      '09:00–13:00, 14:00–16:00 e 17:00–20:00',
    )
  })

  it('says a day without periods is closed', () => {
    expect(formatOpeningPeriods([])).toBe('Encerrado')
  })
})

describe('toOpeningHours', () => {
  const demoRows = [
    ...rowsFor([1, 2, 3, 4, 5], morning, afternoon),
    ...rowsFor([6], morning),
  ]

  it('writes the demo hours as the site always has', () => {
    expect(describeHours(demoRows)).toEqual([
      'Segunda a sexta: 09:00–13:00 e 14:30–19:30',
      'Sábado: 09:00–13:00',
      'Domingo: Encerrado',
    ])
  })

  it('keeps the weekdays of each group for search engines', () => {
    expect(toOpeningHours(demoRows).map(({ weekdays }) => weekdays)).toEqual([
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      ['Saturday'],
      ['Sunday'],
    ])
  })

  it('names the whole week once when every day is the same', () => {
    expect(describeHours(rowsFor([1, 2, 3, 4, 5, 6, 7], morning))).toEqual([
      'Segunda a domingo: 09:00–13:00',
    ])
  })

  it('says every day is closed when there are no hours', () => {
    expect(describeHours([])).toEqual(['Segunda a domingo: Encerrado'])
  })

  it('sets one odd day in the middle apart', () => {
    const rows = [...rowsFor([1, 2, 4, 5], morning), ...rowsFor([3], afternoon)]

    expect(describeHours(rows)).toEqual([
      'Segunda e terça: 09:00–13:00',
      'Quarta: 14:30–19:30',
      'Quinta e sexta: 09:00–13:00',
      'Sábado e domingo: Encerrado',
    ])
  })

  it('does not join equal days that are not in a row', () => {
    expect(describeHours(rowsFor([1, 3, 5], morning))).toEqual([
      'Segunda: 09:00–13:00',
      'Terça: Encerrado',
      'Quarta: 09:00–13:00',
      'Quinta: Encerrado',
      'Sexta: 09:00–13:00',
      'Sábado e domingo: Encerrado',
    ])
  })

  it('does not join the last day of the week with the first', () => {
    expect(describeHours(rowsFor([1, 7], morning))).toEqual([
      'Segunda: 09:00–13:00',
      'Terça a sábado: Encerrado',
      'Domingo: 09:00–13:00',
    ])
  })

  it('puts the periods of a day in time order', () => {
    expect(describeHours(rowsFor([1], afternoon, morning))[0]).toBe(
      'Segunda: 09:00–13:00 e 14:30–19:30',
    )
  })
})

describe('openingHoursPlaceholder', () => {
  it('holds no hour of the clinic', () => {
    const times = openingHoursPlaceholder.flatMap(({ periods }) =>
      periods.flatMap(({ opens, closes }) => [opens, closes]),
    )

    expect(new Set(times)).toEqual(new Set(['00:00']))
  })
})
