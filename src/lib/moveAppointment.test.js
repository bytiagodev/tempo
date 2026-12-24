import { describe, expect, it } from 'vitest'
import { findMoveTimes, notMovableText } from '@/lib/moveAppointment'
import { noPreference } from '@/lib/physiotherapistChoice'
import { formatLisbonTime } from '@/lib/time'

const now = new Date('2026-12-18T10:00:00Z')
const joana = { id: 'joana', full_name: 'Joana Sarmento' }
const duarte = { id: 'duarte', full_name: 'Duarte Meireles' }
const day = '2026-12-21'

const appointment = {
  id: 'own',
  status: 'confirmada',
  startsAt: '2026-12-21T10:00:00+00:00',
  endsAt: '2026-12-21T10:45:00+00:00',
  durationMinutes: 45,
  physiotherapistId: 'joana',
}

function interval(physiotherapistId, startTime, endTime) {
  return {
    physiotherapist_id: physiotherapistId,
    starts_at: `${day}T${startTime}:00Z`,
    ends_at: `${day}T${endTime}:00Z`,
  }
}

function times({ physiotherapist = joana, busyIntervals } = {}) {
  const found = findMoveTimes({
    appointment,
    physiotherapist,
    rows: {
      physiotherapists: [joana, duarte],
      openIntervals: [
        interval('joana', '09:30', '11:30'),
        interval('duarte', '09:30', '11:30'),
      ],
      busyIntervals: busyIntervals ?? [interval('joana', '10:00', '10:45')],
    },
    lisbonDay: day,
    now,
  })

  return found.slots.map(formatLisbonTime)
}

describe('findMoveTimes', () => {
  it('does not count the appointment against itself and leaves out its own time', () => {
    expect(times()).toEqual(['09:30', '09:45', '10:15', '10:30', '10:45'])
  })

  it('offers the same time with another physiotherapist', () => {
    expect(times({ physiotherapist: duarte })).toContain('10:00')
  })

  it('offers the same time without preference only when someone else is free', () => {
    expect(times({ physiotherapist: noPreference })).toContain('10:00')
    expect(
      times({
        physiotherapist: noPreference,
        busyIntervals: [
          interval('joana', '10:00', '10:45'),
          interval('duarte', '09:30', '11:30'),
        ],
      }),
    ).toEqual(['09:30', '09:45', '10:15', '10:30', '10:45'])
  })

  it('frees only one of two identical intervals, so an absence over it still blocks', () => {
    expect(
      times({
        busyIntervals: [
          interval('joana', '10:00', '10:45'),
          interval('joana', '10:00', '10:45'),
        ],
      }),
    ).toEqual(['10:45'])
  })

  it('keeps everything else that is busy', () => {
    expect(
      times({
        busyIntervals: [
          interval('joana', '10:00', '10:45'),
          interval('joana', '10:45', '11:30'),
        ],
      }),
    ).toEqual(['09:30', '09:45'])
  })
})

describe('notMovableText', () => {
  it('lets a confirmed appointment that has not started be moved', () => {
    expect(notMovableText(appointment, now)).toBeNull()
  })

  it.each([
    [null, 'Esta consulta já não existe.'],
    [{ ...appointment, status: 'cancelada' }, 'Esta consulta foi cancelada.'],
    [
      { ...appointment, status: 'concluida' },
      'Esta consulta já foi registada.',
    ],
    [{ ...appointment, status: 'faltou' }, 'Esta consulta já foi registada.'],
    [
      { ...appointment, startsAt: now.toISOString() },
      'Esta consulta já começou e não pode ser remarcada.',
    ],
  ])('says why not for %o', (stored, text) => {
    expect(notMovableText(stored, now)).toBe(text)
  })
})
