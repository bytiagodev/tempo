import { describe, expect, it } from 'vitest'
import {
  buildDashboard,
  countByStatus,
  findNextAppointment,
  sortByStart,
  todayRange,
  toAppointment,
} from '@/lib/dashboard'

function row(id, startsAt, status = 'confirmada') {
  return {
    id,
    starts_at: startsAt,
    ends_at: new Date(new Date(startsAt).getTime() + 45 * 60000).toISOString(),
    status,
    physiotherapist_id: 'joana',
    physiotherapists: { full_name: 'Joana Sarmento' },
    patients: { full_name: `Paciente ${id}` },
    services: { name: 'Sessão de fisioterapia' },
  }
}

function appointment(id, startsAt, status = 'confirmada') {
  return toAppointment(row(id, startsAt, status))
}

describe('todayRange', () => {
  it('runs from Lisbon midnight to the next Lisbon midnight in winter', () => {
    expect(todayRange(new Date('2026-12-18T10:00:00Z'))).toEqual({
      rangeStart: '2026-12-18T00:00:00.000Z',
      rangeEnd: '2026-12-19T00:00:00.000Z',
    })
  })

  it('follows the Lisbon day, not the UTC day, in summer', () => {
    expect(todayRange(new Date('2026-07-14T23:30:00Z'))).toEqual({
      rangeStart: '2026-07-14T23:00:00.000Z',
      rangeEnd: '2026-07-15T23:00:00.000Z',
    })
  })

  it('is 23 hours long on the day the clocks go forward', () => {
    expect(todayRange(new Date('2026-03-29T12:00:00Z'))).toEqual({
      rangeStart: '2026-03-29T00:00:00.000Z',
      rangeEnd: '2026-03-29T23:00:00.000Z',
    })
  })

  it('is 25 hours long on the day the clocks go back', () => {
    expect(todayRange(new Date('2026-10-25T12:00:00Z'))).toEqual({
      rangeStart: '2026-10-24T23:00:00.000Z',
      rangeEnd: '2026-10-26T00:00:00.000Z',
    })
  })

  it('changes day exactly at Lisbon midnight', () => {
    expect(todayRange(new Date('2026-12-17T23:59:59.999Z')).rangeStart).toBe(
      '2026-12-17T00:00:00.000Z',
    )
    expect(todayRange(new Date('2026-12-18T00:00:00.000Z')).rangeStart).toBe(
      '2026-12-18T00:00:00.000Z',
    )
  })
})

describe('toAppointment', () => {
  it('keeps only what the Painel shows', () => {
    expect(toAppointment(row('a', '2026-12-18T09:00:00+00:00'))).toEqual({
      id: 'a',
      startsAt: '2026-12-18T09:00:00+00:00',
      endsAt: '2026-12-18T09:45:00.000Z',
      physiotherapistId: 'joana',
      physiotherapistName: 'Joana Sarmento',
      status: 'confirmada',
      patientName: 'Paciente a',
      serviceName: 'Sessão de fisioterapia',
    })
  })
})

describe('sortByStart', () => {
  it('orders by start time without changing the input', () => {
    const late = appointment('a', '2026-12-18T15:00:00Z')
    const early = appointment('b', '2026-12-18T09:00:00Z')
    const input = [late, early]

    expect(sortByStart(input)).toEqual([early, late])
    expect(input).toEqual([late, early])
  })

  it('orders different offsets by the instant they mean', () => {
    const earlier = appointment('a', '2026-07-14T10:00:00+01:00')
    const later = appointment('b', '2026-07-14T09:30:00+00:00')

    expect(sortByStart([later, earlier])).toEqual([earlier, later])
  })

  it('keeps two appointments with the same start in a fixed order', () => {
    const first = appointment('a', '2026-12-18T09:00:00Z', 'cancelada')
    const second = appointment('b', '2026-12-18T09:00:00Z')

    expect(sortByStart([second, first])).toEqual([first, second])
  })
})

describe('countByStatus', () => {
  it('gives zero for every status on an empty day', () => {
    expect(countByStatus([])).toEqual({
      confirmada: 0,
      por_registar: 0,
      concluida: 0,
      faltou: 0,
      cancelada: 0,
    })
  })

  it('counts each status, cancelled ones included', () => {
    const counts = countByStatus([
      appointment('a', '2026-12-18T09:00:00Z'),
      appointment('b', '2026-12-18T10:00:00Z'),
      appointment('c', '2026-12-18T11:00:00Z', 'concluida'),
      appointment('d', '2026-12-18T12:00:00Z', 'faltou'),
      appointment('e', '2026-12-18T13:00:00Z', 'cancelada'),
    ])

    expect(counts).toEqual({
      confirmada: 2,
      por_registar: 0,
      concluida: 1,
      faltou: 1,
      cancelada: 1,
    })
  })
})

describe('findNextAppointment', () => {
  const now = new Date('2026-12-18T10:00:00Z')

  it('is the first confirmed appointment after now', () => {
    const next = appointment('b', '2026-12-18T11:00:00Z')

    expect(
      findNextAppointment(
        [
          appointment('a', '2026-12-18T09:00:00Z'),
          appointment('c', '2026-12-18T14:00:00Z'),
          next,
        ],
        now,
      ),
    ).toEqual(next)
  })

  it('counts an appointment that starts exactly now', () => {
    const starting = appointment('a', '2026-12-18T10:00:00Z')

    expect(findNextAppointment([starting], now)).toEqual(starting)
  })

  it('skips one that started a millisecond ago', () => {
    expect(
      findNextAppointment([appointment('a', '2026-12-18T09:59:59.999Z')], now),
    ).toBeNull()
  })

  it('skips finished, missed and cancelled appointments', () => {
    expect(
      findNextAppointment(
        [
          appointment('a', '2026-12-18T11:00:00Z', 'concluida'),
          appointment('b', '2026-12-18T12:00:00Z', 'faltou'),
          appointment('c', '2026-12-18T13:00:00Z', 'cancelada'),
        ],
        now,
      ),
    ).toBeNull()
  })

  it('is null when there is nothing at all', () => {
    expect(findNextAppointment([], now)).toBeNull()
  })
})

describe('buildDashboard', () => {
  const now = new Date('2026-12-18T10:00:00Z')

  it('shows an empty day and the next patient on a later day', () => {
    const dashboard = buildDashboard({
      now,
      todayRows: [],
      upcomingRows: [row('a', '2026-12-21T09:00:00+00:00')],
    })

    expect(dashboard.lisbonDay).toBe('2026-12-18')
    expect(dashboard.today).toEqual([])
    expect(dashboard.counts.confirmada).toBe(0)
    expect(dashboard.next).toMatchObject({
      id: 'a',
      lisbonDay: '2026-12-21',
      startsToday: false,
    })
  })

  it('keeps cancelled appointments in the list and in the counts', () => {
    const dashboard = buildDashboard({
      now,
      todayRows: [
        row('b', '2026-12-18T09:00:00Z', 'cancelada'),
        row('a', '2026-12-18T08:00:00Z', 'cancelada'),
      ],
      upcomingRows: [],
    })

    expect(dashboard.today.map((item) => item.id)).toEqual(['a', 'b'])
    expect(dashboard.counts.cancelada).toBe(2)
    expect(dashboard.next).toBeNull()
  })

  it('finds the next patient today', () => {
    const dashboard = buildDashboard({
      now,
      todayRows: [
        row('a', '2026-12-18T09:00:00Z', 'concluida'),
        row('b', '2026-12-18T14:30:00Z'),
      ],
      upcomingRows: [row('b', '2026-12-18T14:30:00Z')],
    })

    expect(dashboard.next).toMatchObject({ id: 'b', startsToday: true })
  })

  it('has no next patient when nothing is confirmed', () => {
    expect(
      buildDashboard({ now, todayRows: [], upcomingRows: [] }).next,
    ).toBeNull()
  })

  it('counts a 23:30 appointment as today and the next day as another day', () => {
    const lateNow = new Date('2026-12-18T23:10:00Z')
    const dashboard = buildDashboard({
      now: lateNow,
      todayRows: [row('a', '2026-12-18T23:30:00Z')],
      upcomingRows: [],
    })

    expect(dashboard.next).toMatchObject({ id: 'a', startsToday: true })
  })

  it('uses the Lisbon day on the day the clocks go back', () => {
    const dashboard = buildDashboard({
      now: new Date('2026-10-25T00:30:00Z'),
      todayRows: [],
      upcomingRows: [row('a', '2026-10-25T23:30:00Z')],
    })

    expect(dashboard.lisbonDay).toBe('2026-10-25')
    expect(dashboard.next).toMatchObject({ lisbonDay: '2026-10-25' })
  })

  it('puts an appointment just after midnight on the next Lisbon day in summer', () => {
    const dashboard = buildDashboard({
      now: new Date('2026-07-14T20:00:00Z'),
      todayRows: [],
      upcomingRows: [row('a', '2026-07-14T23:00:00Z')],
    })

    expect(dashboard.lisbonDay).toBe('2026-07-14')
    expect(dashboard.next).toMatchObject({
      lisbonDay: '2026-07-15',
      startsToday: false,
    })
  })
})

describe('por registar and names', () => {
  const now = new Date('2026-12-18T10:00:00Z')

  it('counts an ended confirmed appointment apart from the confirmed ones', () => {
    const dashboard = buildDashboard({
      now,
      todayRows: [
        row('a', '2026-12-18T09:00:00Z'),
        row('b', '2026-12-18T09:15:00Z'),
        row('c', '2026-12-18T09:30:00Z'),
        row('d', '2026-12-18T14:00:00Z'),
      ],
      upcomingRows: [],
    })

    expect(dashboard.today.map((item) => item.status)).toEqual([
      'por_registar',
      'por_registar',
      'confirmada',
      'confirmada',
    ])
    expect(dashboard.counts).toMatchObject({ confirmada: 2, por_registar: 2 })
  })

  it('shows whose appointments they are only with more than one physiotherapist', () => {
    const built = (physiotherapistRows) =>
      buildDashboard({
        now,
        todayRows: [row('a', '2026-12-18T14:00:00Z')],
        upcomingRows: [],
        physiotherapistRows,
      }).showPhysiotherapist

    expect(built([{ id: 'joana', active: true }])).toBe(false)
    expect(
      built([
        { id: 'joana', active: true },
        { id: 'duarte', active: true },
      ]),
    ).toBe(true)
    expect(
      built([
        { id: 'joana', active: true },
        { id: 'duarte', active: false },
      ]),
    ).toBe(false)
  })
})
