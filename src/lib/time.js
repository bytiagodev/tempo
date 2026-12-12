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

export function formatLisbonDay(lisbonDay) {
  const midnight = toLisbonDate(lisbonMidnight(lisbonDay))

  return format(midnight, "EEEE, d 'de' MMMM", { locale: pt })
}
