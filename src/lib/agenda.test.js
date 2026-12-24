import { describe, expect, it } from 'vitest'
import { buildAgenda, findAppointment, selectPeople } from '@/lib/agenda'
import {
  appointmentRow,
  duarte,
  hoursRows,
  joana,
  timeOffRow,
} from '@/lib/agendaRows.fixture'
import { formatLisbonTime } from '@/lib/time'

const friday = '2026-12-18'
const morning = new Date('2026-12-18T07:00:00Z')

function build(overrides = {}) {
  return buildAgenda({
    now: morning,
    lisbonDay: friday,
    physiotherapistRows: [joana, duarte],
    appointmentRows: [],
    timeOffRows: [],
    workingHourRows: [...hoursRows('joana'), ...hoursRows('duarte')],
    ...overrides,
  })
}

function times(spans) {
  return spans.map(
    (span) => `${formatLisbonTime(span.start)}-${formatLisbonTime(span.end)}`,
  )
}

describe('buildAgenda', () => {
  it('lists the physiotherapists in the given order with their own appointments in time order', () => {
    const agenda = build({
      appointmentRows: [
        appointmentRow('b', 'joana', '2026-12-18T11:00Z', '2026-12-18T11:45Z'),
        appointmentRow('c', 'duarte', '2026-12-18T09:00Z', '2026-12-18T09:45Z'),
        appointmentRow('a', 'joana', '2026-12-18T09:00Z', '2026-12-18T09:45Z'),
      ],
    })

    expect(agenda.people.map((person) => person.name)).toEqual([
      'Joana Sarmento',
      'Duarte Meireles',
    ])
    expect(agenda.people[0].appointments.map((item) => item.id)).toEqual([
      'a',
      'b',
    ])
  })

  it('shows an ended confirmed appointment as to be recorded, at the end time too', () => {
    const agenda = build({
      now: new Date('2026-12-18T09:45:00Z'),
      appointmentRows: [
        appointmentRow('a', 'joana', '2026-12-18T09:00Z', '2026-12-18T09:45Z'),
        appointmentRow('b', 'joana', '2026-12-18T09:45Z', '2026-12-18T10:30Z'),
      ],
    })

    expect(agenda.people[0].appointments.map((item) => item.status)).toEqual([
      'por_registar',
      'confirmada',
    ])
  })

  it('works out the free time of each person around appointments and absences', () => {
    const agenda = build({
      appointmentRows: [
        appointmentRow('a', 'joana', '2026-12-18T10:00Z', '2026-12-18T11:00Z'),
        appointmentRow(
          'x',
          'joana',
          '2026-12-18T15:00Z',
          '2026-12-18T16:00Z',
          'cancelada',
        ),
      ],
      timeOffRows: [
        timeOffRow('duarte', '2026-12-18T14:30Z', '2026-12-18T19:30Z'),
      ],
    })

    expect(times(agenda.people[0].free)).toEqual([
      '09:00-10:00',
      '11:00-13:00',
      '14:30-19:30',
    ])
    expect(times(agenda.people[1].free)).toEqual(['09:00-13:00'])
  })

  it('leaves out free gaps under half an hour and the time already gone', () => {
    const agenda = build({
      now: new Date('2026-12-18T10:07:00Z'),
      appointmentRows: [
        appointmentRow('a', 'joana', '2026-12-18T10:30Z', '2026-12-18T12:45Z'),
      ],
    })

    expect(times(agenda.people[0].free)).toEqual(['14:30-19:30'])
  })

  it('offers no free time on a past day', () => {
    const agenda = build({ now: new Date('2026-12-19T09:00:00Z') })

    expect(agenda.people[0].free).toEqual([])
  })

  it('says who does not work and who is away the whole day', () => {
    const agenda = build({
      workingHourRows: hoursRows('joana'),
      timeOffRows: [
        timeOffRow('joana', '2026-12-18T00:00Z', '2026-12-19T00:00Z'),
      ],
    })

    expect(agenda.people.map((person) => person.state)).toEqual([
      'absent',
      'off',
    ])
    expect(agenda.closed).toBe(false)
  })

  it('cuts an absence that crosses midnight to the day', () => {
    const agenda = build({
      timeOffRows: [
        timeOffRow('joana', '2026-12-17T22:00Z', '2026-12-18T10:00Z'),
        timeOffRow('duarte', '2026-12-18T17:00Z', '2026-12-20T10:00Z'),
      ],
    })

    expect(agenda.people[0].absences[0]).toMatchObject({
      startsEarlier: true,
      endsLater: false,
    })
    expect(times(agenda.people[0].absences)).toEqual(['00:00-10:00'])
    expect(agenda.people[1].absences[0]).toMatchObject({
      startsEarlier: false,
      endsLater: true,
    })
  })

  it('ignores an absence that only touches the edges of the day', () => {
    const agenda = build({
      timeOffRows: [
        timeOffRow(null, '2026-12-17T00:00Z', '2026-12-18T00:00Z'),
        timeOffRow(null, '2026-12-19T00:00Z', '2026-12-20T00:00Z'),
      ],
    })

    expect(agenda.clinicAbsences).toEqual([])
    expect(agenda.closed).toBe(false)
  })

  it('is closed on a holiday and on a day nobody works, but not for part of a day', () => {
    const holiday = build({
      timeOffRows: [
        timeOffRow(null, '2026-12-18T00:00Z', '2026-12-19T00:00Z', 'Feriado'),
      ],
    })
    const sunday = build({ workingHourRows: [] })
    const afternoon = build({
      timeOffRows: [timeOffRow(null, '2026-12-18T14:00Z', '2026-12-19T00:00Z')],
    })

    expect(holiday.closed).toBe(true)
    expect(sunday.closed).toBe(true)
    expect(afternoon.closed).toBe(false)
  })

  it('keeps an inactive physiotherapist only when they have an appointment that day', () => {
    const inactive = { ...duarte, active: false }
    const without = build({ physiotherapistRows: [joana, inactive] })
    const withOne = build({
      physiotherapistRows: [joana, inactive],
      appointmentRows: [
        appointmentRow('a', 'duarte', '2026-12-18T09:00Z', '2026-12-18T09:45Z'),
      ],
    })

    expect(without.people.map((person) => person.id)).toEqual(['joana'])
    expect(withOne.people[1]).toMatchObject({
      id: 'duarte',
      state: 'inactive',
      free: [],
    })
  })

  it('places the hours by Lisbon time on both days the clocks change', () => {
    for (const [lisbonDay, first] of [
      ['2026-03-29', '2026-03-29T08:00:00.000Z'],
      ['2026-10-25', '2026-10-25T09:00:00.000Z'],
    ]) {
      const agenda = build({
        lisbonDay,
        now: new Date('2026-01-01T00:00:00Z'),
      })

      expect(new Date(agenda.people[0].hours[0].start).toISOString()).toBe(
        first,
      )
    }
  })
})

describe('selectPeople', () => {
  const agenda = build()

  it('shows one when the id is theirs', () => {
    const { chosenId, shownPeople } = selectPeople(agenda, 'duarte')

    expect(chosenId).toBe('duarte')
    expect(shownPeople.map((person) => person.id)).toEqual(['duarte'])
  })

  it.each([null, '', 'qualquer', 'ninguem'])(
    'shows everyone for "%s"',
    (id) => {
      const { chosenId, shownPeople } = selectPeople(agenda, id)

      expect(chosenId).toBeNull()
      expect(shownPeople).toHaveLength(2)
    },
  )
})

describe('findAppointment', () => {
  const agenda = build({
    appointmentRows: [
      appointmentRow('a', 'joana', '2026-12-18T10:00Z', '2026-12-18T11:00Z'),
      appointmentRow('b', 'duarte', '2026-12-18T10:00Z', '2026-12-18T11:00Z'),
    ],
  })

  it('finds an appointment of anyone, with what the panel shows', () => {
    expect(findAppointment({ agenda, week: null }, 'b')).toMatchObject({
      id: 'b',
      patientName: 'Paciente b',
      patientPhone: '910000001',
      patientEmail: null,
      physiotherapistName: 'Duarte Meireles',
      reference: 'TP-4K7Q',
      source: 'online',
    })
  })

  it('looks through every day of a loaded week', () => {
    const emptyDay = build()
    const week = { days: [{ agenda: emptyDay }, { agenda }] }

    expect(findAppointment({ agenda: emptyDay, week }, 'a').id).toBe('a')
  })

  it.each(['c', '', 'a%20', "' or 1=1"])('finds nothing for "%s"', (id) => {
    expect(findAppointment({ agenda, week: null }, id)).toBeNull()
  })
})
