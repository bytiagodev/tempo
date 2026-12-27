import { describe, expect, it } from 'vitest'
import {
  appointmentCountText,
  isPatientId,
  splitAppointments,
} from '@/lib/patientRecord'

const now = '2030-05-07T10:00:00Z'

function appointment(id, startsAt, endsAt, status = 'confirmada') {
  return { id, startsAt, endsAt, status }
}

const idsOf = (appointments) => appointments.map(({ id }) => id)

describe('isPatientId', () => {
  it('accepts a UUID in either case', () => {
    expect(isPatientId('0b6f0c9e-1d2a-4b3c-8d4e-5f6a7b8c9d0e')).toBe(true)
    expect(isPatientId('0B6F0C9E-1D2A-4B3C-8D4E-5F6A7B8C9D0E')).toBe(true)
  })

  it.each([undefined, '', 'paciente-de-teste', '0b6f0c9e1d2a4b3c8d4e'])(
    'refuses %s',
    (text) => {
      expect(isPatientId(text)).toBe(false)
    },
  )
})

describe('splitAppointments', () => {
  const lastWeek = appointment(
    'lastWeek',
    '2030-04-30T09:00:00+00:00',
    '2030-04-30T09:45:00+00:00',
    'faltou',
  )
  const justEnded = appointment(
    'justEnded',
    '2030-05-07T09:15:00Z',
    '2030-05-07T10:00:00Z',
  )
  const inProgress = appointment(
    'inProgress',
    '2030-05-07T09:45:00Z',
    '2030-05-07T10:30:00Z',
  )
  const tomorrow = appointment(
    'tomorrow',
    '2030-05-08T09:00:00Z',
    '2030-05-08T09:45:00Z',
    'cancelada',
  )
  const nextMonth = appointment(
    'nextMonth',
    '2030-06-07T09:00:00Z',
    '2030-06-07T09:45:00Z',
  )

  it('puts what has not ended first to last, and what has ended last to first', () => {
    const { upcoming, past } = splitAppointments(
      [nextMonth, lastWeek, tomorrow, justEnded, inProgress],
      now,
    )

    expect(idsOf(upcoming)).toEqual(['inProgress', 'tomorrow', 'nextMonth'])
    expect(idsOf(past)).toEqual(['justEnded', 'lastWeek'])
  })

  it('gives two empty groups without appointments', () => {
    expect(splitAppointments([], now)).toEqual({ upcoming: [], past: [] })
  })
})

describe('appointmentCountText', () => {
  it('counts in the singular and the plural', () => {
    expect(appointmentCountText(1)).toBe('1 consulta')
    expect(appointmentCountText(57)).toBe('57 consultas')
  })
})
