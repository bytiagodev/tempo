import { describe, expect, it } from 'vitest'
import {
  appointmentRow,
  duarte,
  hoursRows,
  joana,
  timeOffRow,
} from '@/lib/agendaRows.fixture'
import {
  buildWeek,
  layoutWeek,
  personWeek,
  selectWeekPerson,
  summariseWeek,
  weekRange,
} from '@/lib/agendaWeek'
import { formatLisbonTime } from '@/lib/time'

const morning = new Date('2026-12-18T07:00:00Z')

function weekdayRows(physiotherapistId, weekdays = [1, 2, 3, 4, 5]) {
  return weekdays.flatMap((weekday) =>
    hoursRows(physiotherapistId).map((row) => ({ ...row, weekday })),
  )
}

function build({ lisbonDay = '2026-12-16', ...overrides } = {}) {
  return buildWeek({
    now: morning,
    lisbonDay,
    physiotherapistRows: [joana, duarte],
    appointmentRows: [],
    timeOffRows: [],
    workingHourRows: [
      ...weekdayRows('joana'),
      ...weekdayRows('duarte', [2, 3, 4, 5]),
    ],
    ...overrides,
  })
}

function daysOf(week, id = 'joana') {
  return personWeek(week, selectWeekPerson(week, id).person)
}

function cellTimes(layout, column) {
  return layout.cells[column].map((cell) =>
    cell.entries.map((entry) =>
      entry.kind === 'absence' ? 'away' : formatLisbonTime(entry.start),
    ),
  )
}

describe('weekRange', () => {
  it('runs from Monday to Sunday', () => {
    const range = { firstDay: '2026-12-14', lastDay: '2026-12-20' }

    expect(weekRange('2026-12-14')).toEqual(range)
    expect(weekRange('2026-12-20')).toEqual(range)
  })

  it('crosses a year end', () => {
    expect(weekRange('2027-01-01')).toEqual({
      firstDay: '2026-12-28',
      lastDay: '2027-01-03',
    })
  })
})

describe('buildWeek', () => {
  it('gives each day its own appointments and working hours', () => {
    const week = build({
      lisbonDay: '2027-01-01',
      appointmentRows: [
        appointmentRow('a', 'joana', '2026-12-31T23:00Z', '2026-12-31T23:45Z'),
        appointmentRow('b', 'joana', '2027-01-01T09:00Z', '2027-01-01T09:45Z'),
      ],
    })

    const days = daysOf(week)

    expect(days.map((day) => day.lisbonDay)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ])
    expect(days.map((day) => day.person.appointments.length)).toEqual([
      0, 0, 0, 1, 1, 0,
    ])
    expect(daysOf(week, 'duarte')[0].person.state).toBe('off')
  })

  it('hides Sunday unless that person has hours or an appointment on it', () => {
    const sundayAppointment = appointmentRow(
      'a',
      'duarte',
      '2026-12-20T10:00Z',
      '2026-12-20T10:45Z',
    )
    const week = build({ appointmentRows: [sundayAppointment] })
    const worksSundays = build({
      workingHourRows: weekdayRows('joana', [1, 7]),
    })

    expect(daysOf(week)).toHaveLength(6)
    expect(daysOf(week, 'duarte')).toHaveLength(7)
    expect(daysOf(worksSundays)).toHaveLength(7)
  })

  it('shows an absence across several days and across midnight on each of them', () => {
    const week = build({
      timeOffRows: [
        timeOffRow('joana', '2026-12-15T17:00Z', '2026-12-17T10:00Z'),
      ],
    })

    expect(
      daysOf(week).map((day) =>
        day.person.absences.map((absence) => [
          absence.startsEarlier,
          absence.endsLater,
        ]),
      ),
    ).toEqual([[], [[false, true]], [[true, true]], [[true, false]], [], []])
  })
})

describe('selectWeekPerson', () => {
  it('is the one asked for, or else the first active one', () => {
    const week = build()

    expect(selectWeekPerson(week, 'duarte').person.id).toBe('duarte')
    expect(selectWeekPerson(week, 'duarte').chosenId).toBe('duarte')
    expect(selectWeekPerson(week, 'ninguem').person.id).toBe('joana')
    expect(selectWeekPerson(week, null).chosenId).toBeNull()
  })

  it('offers an inactive one only in a week with their appointments, never by default', () => {
    const inactive = [{ ...joana, active: false }, duarte]
    const quiet = build({ physiotherapistRows: inactive })
    const booked = build({
      physiotherapistRows: inactive,
      appointmentRows: [
        appointmentRow('a', 'joana', '2026-12-17T10:00Z', '2026-12-17T10:45Z'),
      ],
    })

    expect(quiet.people.map((person) => person.id)).toEqual(['duarte'])
    expect(booked.people.map((person) => person.id)).toEqual([
      'joana',
      'duarte',
    ])
    expect(selectWeekPerson(booked, null).person.id).toBe('duarte')
    expect(daysOf(booked, 'joana')).toHaveLength(6)
  })
})

describe('summariseWeek', () => {
  it('counts appointments and tells a wholly closed week apart', () => {
    const holidays = build({
      timeOffRows: [
        timeOffRow(null, '2026-12-14T00:00Z', '2026-12-21T00:00Z', 'Obras'),
      ],
    })

    expect(summariseWeek(daysOf(build()))).toEqual({
      appointmentCount: 0,
      closed: false,
      closureReasons: [],
    })
    expect(summariseWeek(daysOf(holidays))).toEqual({
      appointmentCount: 0,
      closed: true,
      closureReasons: ['Obras'],
    })
  })
})

describe('layoutWeek', () => {
  it.each([
    ['in spring', ['2026-03-27T09:00Z', '2026-03-30T08:00Z'], '2026-03-29'],
    ['in autumn', ['2026-10-23T08:00Z', '2026-10-26T09:00Z'], '2026-10-25'],
  ])(
    'puts the same clock time on the same line when the clocks change %s',
    (_, [before, after], changeDay) => {
      const later = (instant) =>
        new Date(Date.parse(instant) + 45 * 60 * 1000).toISOString()
      const week = (lisbonDay, instant) =>
        build({
          lisbonDay,
          workingHourRows: weekdayRows('joana', [1, 2, 3, 4, 5, 6, 7]),
          appointmentRows: [
            appointmentRow('a', 'joana', instant, later(instant)),
            appointmentRow(
              's',
              'joana',
              `${changeDay}T${after.slice(11, 16)}Z`,
              later(`${changeDay}T${after.slice(11, 16)}Z`),
            ),
          ],
        })

      const beforeLayout = layoutWeek(daysOf(week(changeDay, before)))

      for (const entry of beforeLayout.entries) {
        expect(formatLisbonTime(entry.start)).toBe(
          formatLisbonTime(beforeLayout.entries[0].start),
        )
        expect(entry.rowLines).toEqual(beforeLayout.entries[0].rowLines)
      }
      expect(beforeLayout.entries).toHaveLength(2)

      const nextWeek = layoutWeek(daysOf(week(after.slice(0, 10), after)))

      expect(nextWeek.entries[0].rowLines).toEqual(
        beforeLayout.entries[0].rowLines,
      )
    },
  )

  it('stacks a cancelled appointment with the one that took its time, booked first', () => {
    const week = build({
      appointmentRows: [
        appointmentRow(
          'old',
          'joana',
          '2026-12-14T09:00Z',
          '2026-12-14T10:00Z',
          'cancelada',
        ),
        appointmentRow(
          'new',
          'joana',
          '2026-12-14T09:00Z',
          '2026-12-14T09:45Z',
        ),
        appointmentRow(
          'next',
          'joana',
          '2026-12-14T10:00Z',
          '2026-12-14T10:45Z',
        ),
      ],
    })

    const layout = layoutWeek(daysOf(week))

    expect(
      layout.cells[0].map((cell) => cell.entries.map((e) => e.id)),
    ).toEqual([['new', 'old'], ['next']])
  })

  it('keeps the appointments of an afternoon away inside it', () => {
    const week = build({
      appointmentRows: [
        appointmentRow(
          'a',
          'joana',
          '2026-12-14T15:00Z',
          '2026-12-14T15:45Z',
          'cancelada',
        ),
      ],
      timeOffRows: [
        timeOffRow('joana', '2026-12-14T14:30Z', '2026-12-14T19:30Z'),
      ],
    })

    const layout = layoutWeek(daysOf(week))

    expect(cellTimes(layout, 0)).toEqual([['away', '15:00']])
    expect(layout.cells[0][0].away).toBe(true)
  })

  it('has nothing to draw when nobody works that week', () => {
    expect(layoutWeek(daysOf(build({ workingHourRows: [] })))).toBeNull()
  })
})
