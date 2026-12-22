import {
  bookingWindowDays,
  minimumNoticeMinutes,
  minutesBetweenStartTimes,
} from '@/lib/bookingRules'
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

function appointmentsThatFit(openRange, duration) {
  const step = minutesToMilliseconds(minutesBetweenStartTimes)
  const appointments = []

  for (
    let start = openRange.start;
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

export function bookingWindow(now) {
  const firstDay = lisbonDayOf(now)
  const lastDay = addDaysToLisbonDay(firstDay, bookingWindowDays)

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
}) {
  const duration = minutesToMilliseconds(durationMinutes)
  const noticeEnd =
    new Date(now).getTime() + minutesToMilliseconds(minimumNoticeMinutes)
  const windowEnd = bookingWindow(now).rangeEnd.getTime()
  const busyRanges = busyIntervals.map(toTimeRange)

  function hasEnoughNotice(appointment) {
    return appointment.start >= noticeEnd
  }

  function isInsideWindow(appointment) {
    return appointment.start < windowEnd
  }

  function isFree(appointment) {
    return !busyRanges.some((busyRange) => overlaps(appointment, busyRange))
  }

  const freeStarts = openIntervals
    .map(toTimeRange)
    .flatMap((openRange) => appointmentsThatFit(openRange, duration))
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
