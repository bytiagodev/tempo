import { TZDateMini, tzOffset } from '@date-fns/tz'
import { format } from 'date-fns'
import { pt } from 'date-fns/locale'

const lisbonTimeZone = 'Europe/Lisbon'
const millisecondsPerMinute = 60 * 1000

function toLisbonDate(instant) {
  return new TZDateMini(new Date(instant).getTime(), lisbonTimeZone)
}

function splitDay(lisbonDay) {
  const [year, month, dayOfMonth] = lisbonDay.split('-').map(Number)

  return { year, monthIndex: month - 1, dayOfMonth }
}

function lisbonMidnight(lisbonDay) {
  const { year, monthIndex, dayOfMonth } = splitDay(lisbonDay)
  const utcMidnight = Date.UTC(year, monthIndex, dayOfMonth)
  const offsetMinutes = tzOffset(lisbonTimeZone, new Date(utcMidnight))

  return new Date(utcMidnight - offsetMinutes * millisecondsPerMinute)
}

export function lisbonDayOf(instant) {
  return format(toLisbonDate(instant), 'yyyy-MM-dd')
}

export function addDaysToLisbonDay(lisbonDay, dayCount) {
  const { year, monthIndex, dayOfMonth } = splitDay(lisbonDay)
  const shifted = Date.UTC(year, monthIndex, dayOfMonth + dayCount)

  return new Date(shifted).toISOString().slice(0, 10)
}

export function isLisbonDay(text) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(text) && addDaysToLisbonDay(text, 0) === text
  )
}

export function isTimeOfDay(text) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text)
}

export function lisbonDayRange(lisbonDay) {
  const nextDay = addDaysToLisbonDay(lisbonDay, 1)

  return {
    dayStart: lisbonMidnight(lisbonDay),
    dayEnd: lisbonMidnight(nextDay),
  }
}

export function formatLisbonTime(instant) {
  return format(toLisbonDate(instant), 'HH:mm')
}

export function formatTimeOfDay(timeOfDay) {
  return timeOfDay.padStart(5, '0')
}

function formatDay(lisbonDay, pattern) {
  const midnight = toLisbonDate(lisbonMidnight(lisbonDay))

  return format(midnight, pattern, { locale: pt })
}

export function formatLisbonDay(lisbonDay) {
  return formatDay(lisbonDay, "EEEE, d 'de' MMMM")
}

export function formatUpcomingLisbonDay(lisbonDay, now) {
  const today = lisbonDayOf(now)

  if (lisbonDay === today) return 'hoje'
  if (lisbonDay === addDaysToLisbonDay(today, 1)) return 'amanhã'
  if (lisbonDay < addDaysToLisbonDay(today, 7)) {
    return formatDay(lisbonDay, 'EEEE').replace('-feira', '')
  }
  return formatDay(lisbonDay, "d 'de' MMMM")
}

export function lisbonWeekday(lisbonDay) {
  const { year, monthIndex, dayOfMonth } = splitDay(lisbonDay)

  return new Date(Date.UTC(year, monthIndex, dayOfMonth)).getUTCDay() || 7
}

export function lisbonInstant(lisbonDay, timeOfDay) {
  const { year, monthIndex, dayOfMonth } = splitDay(lisbonDay)
  const [hours, minutes] = timeOfDay.split(':').map(Number)
  const wallClock = Date.UTC(year, monthIndex, dayOfMonth, hours, minutes)
  const offsetAt = (instant) =>
    tzOffset(lisbonTimeZone, new Date(instant)) * millisecondsPerMinute

  return new Date(wallClock - offsetAt(wallClock - offsetAt(wallClock)))
}

export function lisbonClockStart(lisbonDay) {
  const halfDay = 12 * 60 * millisecondsPerMinute

  return lisbonInstant(lisbonDay, '12:00').getTime() - halfDay
}

export function formatLisbonWeekdayName(lisbonDay) {
  return formatDay(lisbonDay, 'EEEE').replace('-feira', '')
}

export function formatLisbonShortDay(lisbonDay) {
  return formatDay(lisbonDay, 'd MMM')
}

export function formatLisbonDayRange(firstDay, lastDay, today) {
  const year = (lisbonDay) => lisbonDay.slice(0, 4)
  const sameYear = year(firstDay) === year(lastDay)
  const showYear = !sameYear || year(lastDay) !== year(today)
  const withYear = (pattern) => (showYear ? `${pattern} 'de' yyyy` : pattern)
  const sameMonth = firstDay.slice(0, 7) === lastDay.slice(0, 7)
  let firstPattern = "d 'de' MMMM"

  if (sameMonth) firstPattern = 'd'
  if (!sameYear) firstPattern = withYear(firstPattern)

  return `${formatDay(firstDay, firstPattern)} a ${formatDay(lastDay, withYear("d 'de' MMMM"))}`
}

export function formatLisbonDayWithYear(lisbonDay) {
  return formatDay(lisbonDay, "EEEE, d 'de' MMMM 'de' yyyy")
}
