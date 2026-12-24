import { storedStatus } from '@/lib/appointmentStatus'
import { deskBookingRules } from '@/lib/bookingRules'
import { findDeskTimes } from '@/lib/deskBooking'
import { physiotherapistsBehind } from '@/lib/physiotherapistChoice'
import { findFreeSlotsOfAll } from '@/lib/slots'

function isSameInstant(first, second) {
  return Date.parse(first) === Date.parse(second)
}

function withoutAppointment(busyIntervals, appointment) {
  const ownPosition = busyIntervals.findIndex(
    (interval) =>
      interval.physiotherapist_id === appointment.physiotherapistId &&
      isSameInstant(interval.starts_at, appointment.startsAt) &&
      isSameInstant(interval.ends_at, appointment.endsAt),
  )

  return busyIntervals.filter((_, position) => position !== ownPosition)
}

export function findMoveTimes({
  appointment,
  physiotherapist,
  rows,
  lisbonDay,
  now,
}) {
  const freedRows = {
    ...rows,
    busyIntervals: withoutAppointment(rows.busyIntervals, appointment),
  }
  const service = { duration_minutes: appointment.durationMinutes }
  const others = physiotherapistsBehind(
    physiotherapist,
    rows.physiotherapists,
  ).filter(({ id }) => id !== appointment.physiotherapistId)
  const canKeepTheTime = findFreeSlotsOfAll({
    physiotherapists: others,
    openIntervals: freedRows.openIntervals,
    busyIntervals: freedRows.busyIntervals,
    durationMinutes: service.duration_minutes,
    now,
    rules: deskBookingRules,
  }).some((slot) => isSameInstant(slot, appointment.startsAt))

  return findDeskTimes({
    service,
    physiotherapist,
    rows: freedRows,
    lisbonDay,
    now,
    isOffered: (slot) =>
      canKeepTheTime || !isSameInstant(slot, appointment.startsAt),
  })
}

export function notMovableText(appointment, now) {
  if (!appointment) return 'Esta consulta já não existe.'

  const status = storedStatus(appointment.status)
  if (status === 'cancelada') return 'Esta consulta foi cancelada.'
  if (status !== 'confirmada') return 'Esta consulta já foi registada.'
  if (Date.parse(appointment.startsAt) <= new Date(now).getTime()) {
    return 'Esta consulta já começou e não pode ser remarcada.'
  }

  return null
}
