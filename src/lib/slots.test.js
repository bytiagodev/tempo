import { describe, expect, it } from 'vitest'
import { deskBookingRules } from '@/lib/bookingRules'
import {
  bookingWindow,
  findFreeSlots,
  findFreeSlotsOfAll,
  groupSlotsByDayPeriod,
  groupSlotsByHour,
  groupSlotsByLisbonDay,
} from '@/lib/slots'
import { formatLisbonTime } from '@/lib/time'

const monday = '2026-12-14'
const saturday = '2026-12-19'
const fridayBefore = '2026-12-11T10:00:00Z'

const morningStarts = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
]
const afternoonStarts = [
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
  '18:30',
]

function between(startsAt, endsAt) {
  return { starts_at: startsAt, ends_at: endsAt }
}

function winterInterval(lisbonDay, startTime, endTime) {
  return between(
    `${lisbonDay}T${startTime}:00+00:00`,
    `${lisbonDay}T${endTime}:00+00:00`,
  )
}

function weekdayHours(lisbonDay) {
  return [
    winterInterval(lisbonDay, '09:00', '13:00'),
    winterInterval(lisbonDay, '14:30', '19:30'),
  ]
}

function freeSlots({
  openIntervals,
  busyIntervals = [],
  durationMinutes = 45,
  now = fridayBefore,
}) {
  return findFreeSlots({
    openIntervals,
    busyIntervals,
    durationMinutes,
    now,
  })
}

function freeTimes(options) {
  return freeSlots(options).map(formatLisbonTime)
}

function freeMondayMorningTimes(options) {
  return freeTimes({
    openIntervals: [winterInterval(monday, '09:00', '13:00')],
    ...options,
  })
}

describe('findFreeSlots on a free day', () => {
  it('offers nothing on a day without opening hours', () => {
    expect(freeSlots({ openIntervals: [] })).toEqual([])
  })

  it('gives start times as ISO strings in UTC', () => {
    const openIntervals = [winterInterval(monday, '09:00', '10:30')]

    expect(freeSlots({ openIntervals })).toEqual([
      '2026-12-14T09:00:00.000Z',
      '2026-12-14T09:30:00.000Z',
    ])
  })

  it.each([45, 60])(
    'offers every half hour of a Monday for %i minutes',
    (durationMinutes) => {
      const openIntervals = weekdayHours(monday)

      expect(freeTimes({ openIntervals, durationMinutes })).toEqual([
        ...morningStarts,
        ...afternoonStarts,
      ])
    },
  )

  it.each([45, 60])(
    'offers every half hour of a Saturday for %i minutes',
    (durationMinutes) => {
      const openIntervals = [winterInterval(saturday, '09:00', '13:00')]

      expect(freeTimes({ openIntervals, durationMinutes })).toEqual(
        morningStarts,
      )
    },
  )

  it('never lets an appointment run into the lunch break', () => {
    const openIntervals = weekdayHours(monday)

    expect(freeTimes({ openIntervals, durationMinutes: 120 })).toEqual([
      '09:00',
      '09:30',
      '10:00',
      '10:30',
      '11:00',
      '14:30',
      '15:00',
      '15:30',
      '16:00',
      '16:30',
      '17:00',
      '17:30',
    ])
  })

  it('counts the half hours from the start of each open interval', () => {
    const openIntervals = [winterInterval(monday, '09:15', '11:00')]

    expect(freeTimes({ openIntervals })).toEqual(['09:15', '09:45', '10:15'])
  })

  it('offers one start when the service fills the whole open interval', () => {
    expect(freeMondayMorningTimes({ durationMinutes: 240 })).toEqual(['09:00'])
  })

  it('offers nothing when the service is longer than the open interval', () => {
    expect(freeMondayMorningTimes({ durationMinutes: 241 })).toEqual([])
  })

  it('returns the start times in time order', () => {
    const openIntervals = [
      winterInterval(saturday, '09:00', '10:00'),
      winterInterval(monday, '09:00', '10:00'),
    ]

    expect(freeSlots({ openIntervals })).toEqual([
      '2026-12-14T09:00:00.000Z',
      '2026-12-19T09:00:00.000Z',
    ])
  })

  it('lists a start once when two open intervals overlap', () => {
    const openIntervals = [
      winterInterval(monday, '09:00', '11:00'),
      winterInterval(monday, '10:00', '11:30'),
    ]

    expect(freeTimes({ openIntervals })).toEqual([
      '09:00',
      '09:30',
      '10:00',
      '10:30',
    ])
  })
})

describe('findFreeSlots around busy time', () => {
  it('lets appointments touch a busy interval on both sides', () => {
    const busyIntervals = [winterInterval(monday, '10:00', '11:00')]

    expect(
      freeMondayMorningTimes({ busyIntervals, durationMinutes: 60 }),
    ).toEqual(['09:00', '11:00', '11:30', '12:00'])
  })

  it('refuses a start that overlaps a busy interval by one minute', () => {
    const busyIntervals = [winterInterval(monday, '09:59', '11:01')]

    expect(
      freeMondayMorningTimes({ busyIntervals, durationMinutes: 60 }),
    ).toEqual(['11:30', '12:00'])
  })

  it('offers a gap to a shorter service that a longer one cannot use', () => {
    const busyIntervals = [winterInterval(monday, '09:45', '13:00')]

    expect(
      freeMondayMorningTimes({ busyIntervals, durationMinutes: 45 }),
    ).toEqual(['09:00'])
    expect(
      freeMondayMorningTimes({ busyIntervals, durationMinutes: 60 }),
    ).toEqual([])
  })

  it('offers nothing when a busy interval covers exactly the open one', () => {
    const busyIntervals = [winterInterval(monday, '09:00', '13:00')]

    expect(freeMondayMorningTimes({ busyIntervals })).toEqual([])
  })

  it('offers nothing during time off that lasts several days', () => {
    const openIntervals = [...weekdayHours(monday), ...weekdayHours(saturday)]
    const busyIntervals = [
      between('2026-12-12T00:00:00+00:00', '2026-12-21T00:00:00+00:00'),
    ]

    expect(freeSlots({ openIntervals, busyIntervals })).toEqual([])
  })

  it('handles a busy interval off the half hour grid', () => {
    const busyIntervals = [winterInterval(monday, '10:10', '10:20')]

    expect(freeMondayMorningTimes({ busyIntervals })).toEqual([
      '09:00',
      '10:30',
      '11:00',
      '11:30',
      '12:00',
    ])
  })

  it('handles overlapping busy rows in any order', () => {
    const busyIntervals = [
      winterInterval(monday, '11:00', '12:00'),
      winterInterval(monday, '09:00', '10:00'),
      winterInterval(monday, '09:30', '10:30'),
    ]

    expect(
      freeMondayMorningTimes({ busyIntervals, durationMinutes: 30 }),
    ).toEqual(['10:30', '12:00', '12:30'])
  })

  it('leaves its inputs as they were', () => {
    const openIntervals = [
      winterInterval(saturday, '09:00', '13:00'),
      winterInterval(monday, '09:00', '13:00'),
    ]
    const busyIntervals = [
      winterInterval(monday, '11:00', '12:00'),
      winterInterval(monday, '09:00', '10:00'),
    ]
    const originals = structuredClone({ openIntervals, busyIntervals })

    for (const list of [openIntervals, busyIntervals]) {
      list.forEach(Object.freeze)
      Object.freeze(list)
    }
    freeSlots({ openIntervals, busyIntervals })

    expect({ openIntervals, busyIntervals }).toEqual(originals)
  })
})

describe('findFreeSlots and the minimum notice', () => {
  it.each([
    ['2026-12-14T06:59:00Z', '09:00'],
    ['2026-12-14T07:00:00Z', '09:00'],
    ['2026-12-14T07:01:00Z', '09:30'],
  ])('starts the day at the right time when it is %s', (now, firstTime) => {
    expect(freeMondayMorningTimes({ now })[0]).toBe(firstTime)
  })

  it('offers nothing that has already passed', () => {
    const now = '2026-12-14T18:00:00Z'

    expect(freeMondayMorningTimes({ now })).toEqual([])
  })

  it('accepts now as a Date', () => {
    const now = new Date('2026-12-14T09:00:00Z')

    expect(freeMondayMorningTimes({ now })).toEqual(['11:00', '11:30', '12:00'])
  })
})

describe('findFreeSlots and the booking window', () => {
  const now = '2026-12-14T06:00:00Z'

  it('offers the first day, today', () => {
    expect(freeMondayMorningTimes({ now })).toEqual(morningStarts)
  })

  it('offers the last day, 28 days ahead, and nothing after it', () => {
    const openIntervals = [
      winterInterval('2027-01-11', '09:00', '10:00'),
      winterInterval('2027-01-12', '09:00', '10:00'),
    ]

    expect(freeSlots({ openIntervals, now })).toEqual([
      '2027-01-11T09:00:00.000Z',
    ])
  })

  it('counts the days from today in Lisbon, not in UTC', () => {
    const openIntervals = [
      between('2026-08-12T08:00:00+00:00', '2026-08-12T09:00:00+00:00'),
      between('2026-08-13T08:00:00+00:00', '2026-08-13T09:00:00+00:00'),
    ]

    expect(freeSlots({ openIntervals, now: '2026-07-14T23:30:00Z' })).toEqual([
      '2026-08-12T08:00:00.000Z',
    ])
  })
})

describe('findFreeSlots around the clock changes', () => {
  it('keeps the Lisbon hours when the clocks go forward', () => {
    const openIntervals = [
      between('2026-03-28T09:00:00+00:00', '2026-03-28T10:00:00+00:00'),
      between('2026-03-30T08:00:00+00:00', '2026-03-30T09:00:00+00:00'),
    ]
    const slots = freeSlots({ openIntervals, now: '2026-03-27T10:00:00Z' })

    expect(slots).toEqual([
      '2026-03-28T09:00:00.000Z',
      '2026-03-30T08:00:00.000Z',
    ])
    expect(slots.map(formatLisbonTime)).toEqual(['09:00', '09:00'])
  })

  it('keeps the Lisbon hours when the clocks go back', () => {
    const openIntervals = [
      between('2026-10-24T08:00:00+00:00', '2026-10-24T09:00:00+00:00'),
      between('2026-10-26T09:00:00+00:00', '2026-10-26T10:00:00+00:00'),
    ]
    const slots = freeSlots({ openIntervals, now: '2026-10-23T10:00:00Z' })

    expect(slots).toEqual([
      '2026-10-24T08:00:00.000Z',
      '2026-10-26T09:00:00.000Z',
    ])
    expect(slots.map(formatLisbonTime)).toEqual(['09:00', '09:00'])
  })

  it('skips the missing hour inside an open interval', () => {
    const openIntervals = [
      between('2026-03-29T00:00:00+00:00', '2026-03-29T02:00:00+00:00'),
    ]
    const times = freeTimes({
      openIntervals,
      durationMinutes: 30,
      now: '2026-03-27T10:00:00Z',
    })

    expect(times).toEqual(['00:00', '00:30', '02:00', '02:30'])
  })

  it('offers both passes through the repeated hour', () => {
    const openIntervals = [
      between('2026-10-24T23:00:00+00:00', '2026-10-25T03:00:00+00:00'),
    ]
    const times = freeTimes({
      openIntervals,
      durationMinutes: 30,
      now: '2026-10-23T10:00:00Z',
    })

    expect(times).toEqual([
      '00:00',
      '00:30',
      '01:00',
      '01:30',
      '01:00',
      '01:30',
      '02:00',
      '02:30',
    ])
  })
})

describe('findFreeSlotsOfAll', () => {
  const joana = { id: 'joana' }
  const duarte = { id: 'duarte' }

  function of({ id }, interval) {
    return { physiotherapist_id: id, ...interval }
  }

  function freeSlotsOf(physiotherapists, options) {
    return findFreeSlotsOfAll({
      physiotherapists,
      busyIntervals: [],
      durationMinutes: 60,
      now: fridayBefore,
      ...options,
    })
  }

  function freeTimesOf(physiotherapists, options) {
    return freeSlotsOf(physiotherapists, options).map(formatLisbonTime)
  }

  const bothOpen = [
    of(joana, winterInterval(monday, '09:00', '11:00')),
    of(duarte, winterInterval(monday, '10:00', '12:00')),
  ]

  it('gives only the times of the physiotherapists it is asked about', () => {
    expect(freeTimesOf([joana], { openIntervals: bothOpen })).toEqual([
      '09:00',
      '09:30',
      '10:00',
    ])
    expect(freeTimesOf([duarte], { openIntervals: bothOpen })).toEqual([
      '10:00',
      '10:30',
      '11:00',
    ])
    expect(freeTimesOf([], { openIntervals: bothOpen })).toEqual([])
  })

  it('joins the times of all, each once and in time order', () => {
    const openIntervals = bothOpen

    expect(freeTimesOf([duarte, joana], { openIntervals })).toEqual([
      '09:00',
      '09:30',
      '10:00',
      '10:30',
      '11:00',
    ])
  })

  it('never lets the busy time of one take a time from another', () => {
    const openIntervals = [joana, duarte].map((physiotherapist) =>
      of(physiotherapist, winterInterval(monday, '09:00', '10:00')),
    )
    const joanaBusy = of(joana, winterInterval(monday, '09:00', '10:00'))
    const duarteBusy = of(duarte, winterInterval(monday, '09:30', '10:00'))

    expect(
      freeTimesOf([joana, duarte], {
        openIntervals,
        busyIntervals: [joanaBusy],
      }),
    ).toEqual(['09:00'])
    expect(
      freeTimesOf([joana, duarte], {
        openIntervals,
        busyIntervals: [joanaBusy, duarteBusy],
      }),
    ).toEqual([])
  })

  it('never builds an appointment out of the hours of two people', () => {
    const openIntervals = [
      of(joana, winterInterval(monday, '09:00', '09:30')),
      of(duarte, winterInterval(monday, '09:30', '10:00')),
    ]

    expect(freeTimesOf([joana, duarte], { openIntervals })).toEqual([])
  })

  it('skips the missing hour on the day the clocks go forward', () => {
    const openIntervals = [
      of(
        joana,
        between('2026-03-29T00:00:00+00:00', '2026-03-29T01:00:00+00:00'),
      ),
      of(
        duarte,
        between('2026-03-29T00:30:00+00:00', '2026-03-29T02:00:00+00:00'),
      ),
    ]

    expect(
      freeTimesOf([joana, duarte], {
        openIntervals,
        durationMinutes: 30,
        now: '2026-03-27T10:00:00Z',
      }),
    ).toEqual(['00:00', '00:30', '02:00', '02:30'])
  })

  it('keeps both passes through the hour repeated when the clocks go back', () => {
    const openIntervals = [
      of(
        duarte,
        between('2026-10-25T01:00:00+00:00', '2026-10-25T02:00:00+00:00'),
      ),
      of(
        joana,
        between('2026-10-25T00:00:00+00:00', '2026-10-25T01:30:00+00:00'),
      ),
    ]
    const slots = freeSlotsOf([joana, duarte], {
      openIntervals,
      durationMinutes: 30,
      now: '2026-10-23T10:00:00Z',
    })

    expect(slots).toEqual([
      '2026-10-25T00:00:00.000Z',
      '2026-10-25T00:30:00.000Z',
      '2026-10-25T01:00:00.000Z',
      '2026-10-25T01:30:00.000Z',
    ])
    expect(slots.map(formatLisbonTime)).toEqual([
      '01:00',
      '01:30',
      '01:00',
      '01:30',
    ])
  })
})

describe('bookingWindow', () => {
  it('runs from today to 28 days ahead, both whole Lisbon days', () => {
    expect(bookingWindow('2026-12-14T15:00:00Z')).toEqual({
      firstDay: '2026-12-14',
      lastDay: '2027-01-11',
      rangeStart: new Date('2026-12-14T00:00:00Z'),
      rangeEnd: new Date('2027-01-12T00:00:00Z'),
    })
  })

  it('follows the Lisbon offset at each end', () => {
    expect(bookingWindow('2026-03-10T15:00:00Z')).toEqual({
      firstDay: '2026-03-10',
      lastDay: '2026-04-07',
      rangeStart: new Date('2026-03-10T00:00:00Z'),
      rangeEnd: new Date('2026-04-07T23:00:00Z'),
    })
  })
})

describe('groupSlotsByDayPeriod', () => {
  it('splits the day at 13:00 in Lisbon', () => {
    const slots = [
      '2026-12-14T12:30:00.000Z',
      '2026-12-14T13:00:00.000Z',
      '2026-12-14T14:30:00.000Z',
    ]

    expect(groupSlotsByDayPeriod(slots)).toEqual([
      { period: 'morning', slots: slots.slice(0, 1) },
      { period: 'afternoon', slots: slots.slice(1) },
    ])
  })

  it('uses the Lisbon clock in summer', () => {
    const slots = ['2026-07-14T12:00:00.000Z']

    expect(groupSlotsByDayPeriod(slots)).toEqual([
      { period: 'afternoon', slots },
    ])
  })

  it('leaves out a period with no times', () => {
    const slots = ['2026-12-19T09:00:00.000Z']

    expect(groupSlotsByDayPeriod(slots)).toEqual([{ period: 'morning', slots }])
    expect(groupSlotsByDayPeriod([])).toEqual([])
  })
})

describe('groupSlotsByLisbonDay', () => {
  it('gives no days for no slots', () => {
    expect(groupSlotsByLisbonDay([])).toEqual([])
  })

  it('groups the slots by day, in order', () => {
    const slots = [
      '2026-12-14T09:00:00.000Z',
      '2026-12-14T14:30:00.000Z',
      '2026-12-19T09:00:00.000Z',
    ]

    expect(groupSlotsByLisbonDay(slots)).toEqual([
      { lisbonDay: '2026-12-14', slots: slots.slice(0, 2) },
      { lisbonDay: '2026-12-19', slots: slots.slice(2) },
    ])
  })

  it('uses the Lisbon day when the UTC day is different', () => {
    const slots = ['2026-07-14T23:30:00.000Z', '2026-07-15T08:00:00.000Z']

    expect(groupSlotsByLisbonDay(slots)).toEqual([
      { lisbonDay: '2026-07-15', slots },
    ])
  })
})

describe('with the rules of the desk', () => {
  function deskTimes({ open, busy = [], now, durationMinutes = 45 }) {
    return findFreeSlots({
      openIntervals: [open],
      busyIntervals: busy,
      durationMinutes,
      now,
      rules: deskBookingRules,
    }).map((slot) => formatLisbonTime(slot))
  }

  it('offers every quarter hour whose whole appointment fits', () => {
    expect(
      deskTimes({
        open: between('2026-12-14T09:00:00Z', '2026-12-14T10:30:00Z'),
        now: fridayBefore,
      }),
    ).toEqual(['09:00', '09:15', '09:30', '09:45'])
  })

  it('needs no notice, but never offers the present minute or the past', () => {
    const open = between('2026-12-14T09:00:00Z', '2026-12-14T10:30:00Z')

    expect(deskTimes({ open, now: '2026-12-14T09:14:59Z' })).toEqual([
      '09:15',
      '09:30',
      '09:45',
    ])
    expect(deskTimes({ open, now: '2026-12-14T09:15:00Z' })).toEqual([
      '09:30',
      '09:45',
    ])
  })

  it('stays on the quarters of the clock when the hours do not', () => {
    expect(
      deskTimes({
        open: between('2026-12-14T09:10:00Z', '2026-12-14T10:20:00Z'),
        now: fridayBefore,
      }),
    ).toEqual(['09:15', '09:30'])
  })

  it('touches another appointment but never overlaps it', () => {
    expect(
      deskTimes({
        open: between('2026-12-14T09:00:00Z', '2026-12-14T12:00:00Z'),
        busy: [between('2026-12-14T09:45:00Z', '2026-12-14T10:30:00Z')],
        now: fridayBefore,
      }),
    ).toEqual(['09:00', '10:30', '10:45', '11:00', '11:15'])
  })

  it('reaches the 180th day and not the next one', () => {
    const now = '2026-12-14T23:30:00Z'

    expect(bookingWindow(now, deskBookingRules)).toMatchObject({
      firstDay: '2026-12-14',
      lastDay: '2027-06-12',
    })
    expect(
      deskTimes({
        open: between('2027-06-12T08:00:00Z', '2027-06-12T08:45:00Z'),
        now,
      }),
    ).toEqual(['09:00'])
    expect(
      deskTimes({
        open: between('2027-06-13T08:00:00Z', '2027-06-13T08:45:00Z'),
        now,
      }),
    ).toEqual([])
  })
})

describe('groupSlotsByHour', () => {
  it('groups by the Lisbon hour, in summer time too', () => {
    expect(
      groupSlotsByHour([
        '2027-06-14T08:00:00.000Z',
        '2027-06-14T08:45:00.000Z',
        '2027-06-14T09:15:00.000Z',
      ]),
    ).toEqual([
      {
        hour: '09',
        slots: ['2027-06-14T08:00:00.000Z', '2027-06-14T08:45:00.000Z'],
      },
      { hour: '10', slots: ['2027-06-14T09:15:00.000Z'] },
    ])
  })
})
