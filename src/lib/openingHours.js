import { formatList } from '@/lib/list'
import { formatTimeOfDay } from '@/lib/time'

const week = [
  { number: 1, name: 'Segunda', weekday: 'Monday' },
  { number: 2, name: 'Terça', weekday: 'Tuesday' },
  { number: 3, name: 'Quarta', weekday: 'Wednesday' },
  { number: 4, name: 'Quinta', weekday: 'Thursday' },
  { number: 5, name: 'Sexta', weekday: 'Friday' },
  { number: 6, name: 'Sábado', weekday: 'Saturday' },
  { number: 7, name: 'Domingo', weekday: 'Sunday' },
]

function toDay(rows, { number, name, weekday }) {
  const periods = rows
    .filter((row) => row.weekday === number)
    .map((row) => ({
      opens: row.starts_at.slice(0, 5),
      closes: row.ends_at.slice(0, 5),
    }))
    .sort((first, second) => first.opens.localeCompare(second.opens))

  return { name, weekday, periods }
}

export function formatOpeningPeriods(periods) {
  if (periods.length === 0) return 'Encerrado'
  return formatList(
    periods.map(
      ({ opens, closes }) =>
        `${formatTimeOfDay(opens)}–${formatTimeOfDay(closes)}`,
    ),
  )
}

function nameDays(days) {
  const first = days[0].name
  const last = days.at(-1).name

  if (days.length === 1) return first
  if (days.length === 2) return `${first} e ${last.toLowerCase()}`
  return `${first} a ${last.toLowerCase()}`
}

function groupDaysWithSameHours(days) {
  const runs = []

  for (const day of days) {
    const hours = formatOpeningPeriods(day.periods)
    const latestRun = runs.at(-1)

    if (latestRun?.hours === hours) latestRun.days.push(day)
    else runs.push({ hours, days: [day] })
  }
  return runs.map((run) => run.days)
}

export function toOpeningHours(rows) {
  const days = week.map((day) => toDay(rows, day))

  return groupDaysWithSameHours(days).map((run) => ({
    days: nameDays(run),
    weekdays: run.map((day) => day.weekday),
    periods: run[0].periods,
  }))
}

export const openingHoursLoading = { status: 'loading' }

export const openingHoursFailed = { status: 'failed' }

const unreadTime = '00:00'
const unreadPeriod = { opens: unreadTime, closes: unreadTime }

export const openingHoursPlaceholder = [
  { days: 'Segunda a sexta', periods: [unreadPeriod, unreadPeriod] },
  { days: 'Sábado', periods: [unreadPeriod] },
  { days: 'Domingo', periods: [] },
]
