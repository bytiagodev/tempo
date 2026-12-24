import { displayStatus, toRecordStatus } from '@/lib/appointmentStatus'
import { lisbonDayOf, lisbonDayRange } from '@/lib/time'

export const appointmentStatuses = [
  'confirmada',
  toRecordStatus,
  'concluida',
  'faltou',
  'cancelada',
]

export function todayRange(now) {
  const { dayStart, dayEnd } = lisbonDayRange(lisbonDayOf(now))

  return { rangeStart: dayStart.toISOString(), rangeEnd: dayEnd.toISOString() }
}

export function toAppointment(row) {
  return {
    id: row.id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
    patientName: row.patients.full_name,
    serviceName: row.services.name,
    physiotherapistId: row.physiotherapist_id,
    physiotherapistName: row.physiotherapists.full_name,
  }
}

function startTime(appointment) {
  return new Date(appointment.startsAt).getTime()
}

function byStart(first, second) {
  return (
    startTime(first) - startTime(second) || first.id.localeCompare(second.id)
  )
}

export function sortByStart(appointments) {
  return [...appointments].sort(byStart)
}

export function countByStatus(appointments) {
  const counts = Object.fromEntries(
    appointmentStatuses.map((status) => [status, 0]),
  )

  for (const appointment of appointments) counts[appointment.status] += 1

  return counts
}

export function findNextAppointment(appointments, now) {
  const nowTime = new Date(now).getTime()
  const upcoming = appointments.filter(
    (appointment) =>
      appointment.status === 'confirmada' && startTime(appointment) >= nowTime,
  )

  return sortByStart(upcoming)[0] ?? null
}

function withDisplayStatus(appointment, now) {
  return { ...appointment, status: displayStatus(appointment, now) }
}

function hasSeveralPhysiotherapists(physiotherapistRows, appointments) {
  const activeCount = physiotherapistRows.filter((row) => row.active).length
  const named = new Set(
    appointments.map((appointment) => appointment.physiotherapistId),
  )

  return activeCount > 1 || named.size > 1
}

export function buildDashboard({
  now,
  todayRows,
  upcomingRows,
  physiotherapistRows = [],
}) {
  const lisbonDay = lisbonDayOf(now)
  const today = sortByStart(todayRows.map(toAppointment)).map((appointment) =>
    withDisplayStatus(appointment, now),
  )
  const upcoming = upcomingRows.map(toAppointment)
  const next = findNextAppointment([...today, ...upcoming], now)
  const nextDay = next && lisbonDayOf(next.startsAt)

  return {
    lisbonDay,
    showPhysiotherapist: hasSeveralPhysiotherapists(physiotherapistRows, [
      ...today,
      ...upcoming,
    ]),
    today,
    counts: countByStatus(today),
    next: next && {
      ...next,
      lisbonDay: nextDay,
      startsToday: nextDay === lisbonDay,
    },
  }
}
