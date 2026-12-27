import { displayStatus } from '@/lib/appointmentStatus'
import { subtractIntervals } from '@/lib/intervals'
import { lisbonDayOf, lisbonDayRange, lisbonInstant } from '@/lib/time'

export const minimumFreeMinutes = 30

const millisecondsPerMinute = 60 * 1000
const freeStartStep = 15 * millisecondsPerMinute

function time(instant) {
  return new Date(instant).getTime()
}

function byStart(first, second) {
  return first.start - second.start || first.end - second.end
}

function toAppointment(row, now) {
  return {
    id: row.id,
    physiotherapistId: row.physiotherapist_id,
    start: time(row.starts_at),
    end: time(row.ends_at),
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: displayStatus(
      { status: row.status, endsAt: row.ends_at },
      new Date(now),
    ),
    patientId: row.patient_id,
    patientName: row.patients.full_name,
    patientPhone: row.patients.phone,
    patientEmail: row.patients.email,
    serviceName: row.services.name,
    reference: row.reference,
    source: row.source,
  }
}

function toAbsence(row, { dayStart, dayEnd }) {
  const start = time(row.starts_at)
  const end = time(row.ends_at)

  return {
    start: Math.max(start, dayStart),
    end: Math.min(end, dayEnd),
    startsEarlier: start <= dayStart,
    endsLater: end >= dayEnd,
    reason: row.reason || null,
    wholeClinic: row.physiotherapist_id === null,
    physiotherapistId: row.physiotherapist_id,
  }
}

function freeIntervals({ hours, absences, appointments, now, lisbonDay }) {
  const today = lisbonDayOf(now)
  if (lisbonDay < today) return []

  const earliest =
    lisbonDay === today
      ? Math.ceil(time(now) / freeStartStep) * freeStartStep
      : 0
  const busy = [
    ...absences,
    ...appointments.filter((appointment) => appointment.status !== 'cancelada'),
  ]

  return subtractIntervals(hours, busy)
    .map((free) => ({ start: Math.max(free.start, earliest), end: free.end }))
    .filter(
      (free) =>
        free.end - free.start >= minimumFreeMinutes * millisecondsPerMinute,
    )
}

function workState({ active, hours, absences }) {
  if (!active) return 'inactive'
  if (hours.length === 0) return 'off'
  if (subtractIntervals(hours, absences).length === 0) return 'absent'
  return 'working'
}

export function buildAgenda({
  now,
  lisbonDay,
  physiotherapistRows,
  appointmentRows,
  timeOffRows,
  workingHourRows,
}) {
  const range = lisbonDayRange(lisbonDay)
  const day = { dayStart: time(range.dayStart), dayEnd: time(range.dayEnd) }
  const appointments = appointmentRows
    .map((row) => toAppointment(row, now))
    .sort(byStart)
  const absences = timeOffRows
    .map((row) => toAbsence(row, day))
    .filter((absence) => absence.end > absence.start)
    .sort(byStart)

  const people = physiotherapistRows.flatMap((row) => {
    const own = appointments.filter(
      (appointment) => appointment.physiotherapistId === row.id,
    )
    if (!row.active && own.length === 0) return []

    const hours = row.active
      ? workingHourRows
          .filter((hour) => hour.physiotherapist_id === row.id)
          .map((hour) => ({
            start: time(lisbonInstant(lisbonDay, hour.starts_at)),
            end: time(lisbonInstant(lisbonDay, hour.ends_at)),
          }))
          .sort(byStart)
      : []
    const ownAbsences = absences.filter(
      (absence) => absence.wholeClinic || absence.physiotherapistId === row.id,
    )

    return [
      {
        id: row.id,
        name: row.full_name,
        active: row.active,
        hours,
        absences: ownAbsences,
        appointments: own,
        state: workState({
          active: row.active,
          hours,
          absences: ownAbsences,
        }),
        free: freeIntervals({
          hours,
          absences: ownAbsences,
          appointments: own,
          now,
          lisbonDay,
        }),
      },
    ]
  })

  const clinicAbsences = absences.filter((absence) => absence.wholeClinic)
  const closed = people.every(
    (person) => subtractIntervals(person.hours, clinicAbsences).length === 0,
  )

  return {
    lisbonDay,
    people,
    closed,
    clinicAbsences,
  }
}

export function selectPeople(agenda, physiotherapistId) {
  const chosen = agenda.people.find((person) => person.id === physiotherapistId)

  return {
    chosenId: chosen?.id ?? null,
    shownPeople: chosen ? [chosen] : agenda.people,
  }
}

export function findAppointment({ agenda, week }, appointmentId) {
  const agendas = week ? week.days.map((day) => day.agenda) : [agenda]

  for (const person of agendas.flatMap(({ people }) => people)) {
    const appointment = person.appointments.find(
      ({ id }) => id === appointmentId,
    )
    if (appointment) return { ...appointment, physiotherapistName: person.name }
  }

  return null
}
