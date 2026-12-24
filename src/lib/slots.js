import { onlineBookingRules } from '@/lib/bookingRules'
import {
  addDaysToLisbonDay,
  formatLisbonTime,
  lisbonDayOf,
  lisbonDayRange,
} from '@/lib/time'

const millisecondsPerMinute = 60 * 1000
const afternoonStart = '13:00'

function minutesToMilliseconds(minutes) {
  return minutes * millisecondsPerMinute
}

function toTimeRange({ starts_at, ends_at }) {
  return { start: Date.parse(starts_at), end: Date.parse(ends_at) }
}

function overlaps(firstRange, secondRange) {
  return (
    firstRange.start < secondRange.end && secondRange.start < firstRange.end
  )
}

function appointmentsThatFit(openRange, duration, rules) {
  const step = minutesToMilliseconds(rules.minutesBetweenStartTimes)
  const firstStart = rules.startsFollowTheClock
    ? Math.ceil(openRange.start / step) * step
    : openRange.start
  const appointments = []

  for (
    let start = firstStart;
    start + duration <= openRange.end;
    start += step
  ) {
    appointments.push({ start, end: start + duration })
  }

  return appointments
}

function uniqueInTimeOrder(timestamps) {
  return [...new Set(timestamps)].sort((first, second) => first - second)
}

export function bookingWindow(now, rules = onlineBookingRules) {
  const firstDay = lisbonDayOf(now)
  const lastDay = addDaysToLisbonDay(firstDay, rules.bookingWindowDays)

  return {
    firstDay,
    lastDay,
    rangeStart: lisbonDayRange(firstDay).dayStart,
    rangeEnd: lisbonDayRange(lastDay).dayEnd,
  }
}

export function findFreeSlots({
  openIntervals,
  busyIntervals,
  durationMinutes,
  now,
  rules = onlineBookingRules,
}) {
  const duration = minutesToMilliseconds(durationMinutes)
  const currentTime = new Date(now).getTime()
  const noticeEnd =
    currentTime + minutesToMilliseconds(rules.minimumNoticeMinutes)
  const windowEnd = bookingWindow(now, rules).rangeEnd.getTime()
  const busyRanges = busyIntervals.map(toTimeRange)

  function hasEnoughNotice(appointment) {
    return appointment.start > currentTime && appointment.start >= noticeEnd
  }

  function isInsideWindow(appointment) {
    return appointment.start < windowEnd
  }

  function isFree(appointment) {
    return !busyRanges.some((busyRange) => overlaps(appointment, busyRange))
  }

  const freeStarts = openIntervals
    .map(toTimeRange)
    .flatMap((openRange) => appointmentsThatFit(openRange, duration, rules))
    .filter(hasEnoughNotice)
    .filter(isInsideWindow)
    .filter(isFree)
    .map((appointment) => appointment.start)

  return uniqueInTimeOrder(freeStarts).map((start) =>
    new Date(start).toISOString(),
  )
}

export function findFreeSlotsOfAll({
  physiotherapists,
  openIntervals,
  busyIntervals,
  durationMinutes,
  now,
  rules,
}) {
  const freeSlots = physiotherapists.flatMap(({ id }) => {
    function isTheirs({ physiotherapist_id }) {
      return physiotherapist_id === id
    }

    return findFreeSlots({
      openIntervals: openIntervals.filter(isTheirs),
      busyIntervals: busyIntervals.filter(isTheirs),
      durationMinutes,
      now,
      rules,
    })
  })

  return [...new Set(freeSlots)].sort()
}

export function groupSlotsByDayPeriod(slots) {
  function isInTheMorning(slot) {
    return formatLisbonTime(slot) < afternoonStart
  }

  return [
    { period: 'morning', slots: slots.filter(isInTheMorning) },
    {
      period: 'afternoon',
      slots: slots.filter((slot) => !isInTheMorning(slot)),
    },
  ].filter((group) => group.slots.length > 0)
}

export function groupSlotsByLisbonDay(slots) {
  const slotsByDay = new Map()

  for (const slot of slots) {
    const lisbonDay = lisbonDayOf(slot)

    if (!slotsByDay.has(lisbonDay)) slotsByDay.set(lisbonDay, [])
    slotsByDay.get(lisbonDay).push(slot)
  }

  return Array.from(slotsByDay, ([lisbonDay, daySlots]) => ({
    lisbonDay,
    slots: daySlots,
  }))
}

export function groupSlotsByHour(slots) {
  const slotsByHour = new Map()

  for (const slot of slots) {
    const [hour] = formatLisbonTime(slot).split(':')

    if (!slotsByHour.has(hour)) slotsByHour.set(hour, [])
    slotsByHour.get(hour).push(slot)
  }

  return Array.from(slotsByHour, ([hour, hourSlots]) => ({
    hour,
    slots: hourSlots,
  }))
}
