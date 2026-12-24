import { buildAgenda } from '@/lib/agenda'
import { clusterByOverlap, layoutDay } from '@/lib/agendaLayout'
import {
  addDaysToLisbonDay,
  lisbonClockStart,
  lisbonDayOf,
  lisbonWeekday,
} from '@/lib/time'

const sunday = 7

export function weekRange(lisbonDay) {
  const firstDay = addDaysToLisbonDay(lisbonDay, 1 - lisbonWeekday(lisbonDay))

  return { firstDay, lastDay: addDaysToLisbonDay(firstDay, sunday - 1) }
}

function rowsOfDay(rows, lisbonDay) {
  return {
    ...rows,
    appointmentRows: rows.appointmentRows.filter(
      (row) => lisbonDayOf(row.starts_at) === lisbonDay,
    ),
    workingHourRows: rows.workingHourRows.filter(
      (row) => row.weekday === lisbonWeekday(lisbonDay),
    ),
  }
}

export function buildWeek({ now, lisbonDay, ...rows }) {
  const { firstDay } = weekRange(lisbonDay)
  const days = Array.from({ length: sunday }, (_, index) => {
    const day = addDaysToLisbonDay(firstDay, index)

    return {
      lisbonDay: day,
      agenda: buildAgenda({ now, lisbonDay: day, ...rowsOfDay(rows, day) }),
    }
  })
  const listed = new Set(
    days.flatMap(({ agenda }) => agenda.people.map((person) => person.id)),
  )
  const people = rows.physiotherapistRows
    .filter((row) => listed.has(row.id))
    .map((row) => ({ id: row.id, name: row.full_name, active: row.active }))

  return { days, people }
}

export function selectWeekPerson(week, requestedId) {
  const requested = week.people.find((person) => person.id === requestedId)
  const person =
    requested ?? week.people.find((other) => other.active) ?? week.people[0]

  return { person, chosenId: requested?.id ?? null }
}

function withoutWork(person, clinicAbsences) {
  return {
    ...person,
    hours: [],
    absences: clinicAbsences,
    appointments: [],
    free: [],
    state: 'inactive',
  }
}

export function personWeek(week, person) {
  return week.days
    .map(({ lisbonDay, agenda }) => ({
      lisbonDay,
      closed: agenda.closed,
      clinicAbsences: agenda.clinicAbsences,
      person:
        agenda.people.find((other) => other.id === person.id) ??
        withoutWork(person, agenda.clinicAbsences),
    }))
    .filter(
      (day) =>
        lisbonWeekday(day.lisbonDay) !== sunday ||
        day.person.hours.length > 0 ||
        day.person.appointments.length > 0,
    )
}

export function summariseWeek(days) {
  const appointmentCount = days.reduce(
    (count, day) => count + day.person.appointments.length,
    0,
  )
  const reasons = days.flatMap((day) =>
    day.clinicAbsences.map((absence) => absence.reason).filter(Boolean),
  )

  return {
    appointmentCount,
    closed: days.every((day) => day.closed),
    closureReasons: [...new Set(reasons)],
  }
}

function cellsOf(entries) {
  const items = entries.map((entry) => ({
    start: entry.rowLines[0],
    end: entry.rowLines[1],
    status: entry.status,
    entry,
  }))

  return clusterByOverlap(items).map((cluster) => {
    const stacked = cluster.items.map((item) => item.entry)
    const absences = stacked.filter((entry) => entry.kind === 'absence')
    const appointments = stacked.filter((entry) => entry.kind !== 'absence')

    return {
      rowLines: [cluster.start, cluster.end],
      away: absences.length > 0,
      entries: [...absences, ...appointments],
    }
  })
}

export function layoutWeek(days) {
  const columns = days.map((day) => ({
    ...day.person,
    free: [],
    clockStart: lisbonClockStart(day.lisbonDay),
  }))
  const layout = layoutDay(columns, {
    originOf: (column) => column.clockStart,
  })
  if (!layout) return null

  return {
    ...layout,
    cells: layout.columns.map((_, index) =>
      cellsOf(layout.entries.filter((entry) => entry.personIndex === index)),
    ),
  }
}
