import { describe, expect, it } from 'vitest'
import { resolveFirstVisit } from '@/lib/firstVisit'

const assessment = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Avaliação inicial',
  duration_minutes: 60,
  price_cents: 4500,
}
const session = {
  id: '00000000-0000-4000-8000-000000000002',
  name: 'Sessão de fisioterapia',
  duration_minutes: 45,
  price_cents: 3500,
}
const services = [session, assessment]
const joana = { id: 'joana', full_name: 'Joana Sarmento' }
const duarte = { id: 'duarte', full_name: 'Duarte Meireles' }
const now = new Date('2026-12-14T08:00:00Z')

function openDay(lisbonDay, physiotherapist = joana) {
  return {
    physiotherapist_id: physiotherapist.id,
    starts_at: `${lisbonDay}T09:00:00Z`,
    ends_at: `${lisbonDay}T13:00:00Z`,
  }
}

function resolve(availability) {
  return resolveFirstVisit({
    services,
    availability: availability && {
      physiotherapists: [joana, duarte],
      ...availability,
    },
    now,
  })
}

describe('resolveFirstVisit', () => {
  it('offers the first free time of each of the next three free days', () => {
    const { service, freeTimes } = resolve({
      openIntervals: [
        openDay('2026-12-14'),
        openDay('2026-12-15'),
        openDay('2026-12-22'),
        openDay('2026-12-23'),
      ],
      busyIntervals: [
        {
          physiotherapist_id: 'joana',
          starts_at: '2026-12-15T09:00:00Z',
          ends_at: '2026-12-15T10:00:00Z',
        },
      ],
    })

    expect(service).toBe(assessment)
    expect(freeTimes.map(({ dayLabel, time }) => [dayLabel, time])).toEqual([
      ['hoje', '10:00'],
      ['amanhã', '10:00'],
      ['22 de dezembro', '09:00'],
    ])
  })

  it('offers the earliest time of all the physiotherapists', () => {
    const { freeTimes } = resolve({
      openIntervals: [
        openDay('2026-12-15'),
        openDay('2026-12-15', duarte),
        openDay('2026-12-16', duarte),
      ],
      busyIntervals: [
        {
          physiotherapist_id: 'joana',
          starts_at: '2026-12-15T09:00:00Z',
          ends_at: '2026-12-15T13:00:00Z',
        },
      ],
    })

    expect(freeTimes.map(({ slot }) => slot)).toEqual([
      '2026-12-15T09:00:00.000Z',
      '2026-12-16T09:00:00.000Z',
    ])
  })

  it('links each time to that choice in the booking, with no preference', () => {
    const { freeTimes } = resolve({
      openIntervals: [openDay('2026-12-15')],
      busyIntervals: [],
    })

    expect(freeTimes[0].path).toBe(
      `/marcar?servico=${assessment.id}&fisioterapeuta=qualquer&dia=2026-12-15&hora=09%3A00`,
    )
  })

  it('needs room for the whole assessment, not for a shorter session', () => {
    const { freeTimes } = resolve({
      openIntervals: [
        {
          physiotherapist_id: 'joana',
          starts_at: '2026-12-15T09:00:00Z',
          ends_at: '2026-12-15T09:45:00Z',
        },
      ],
      busyIntervals: [],
    })

    expect(freeTimes).toEqual([])
  })

  it('keeps the price when the availability is missing', () => {
    expect(resolve(undefined)).toEqual({ service: assessment, freeTimes: [] })
  })

  it('offers nothing when the assessment is not on sale', () => {
    expect(
      resolveFirstVisit({
        services: [session],
        availability: {
          physiotherapists: [joana],
          openIntervals: [openDay('2026-12-15')],
          busyIntervals: [],
        },
        now,
      }),
    ).toEqual({ service: undefined, freeTimes: [] })
  })
})
