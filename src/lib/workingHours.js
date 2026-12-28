export const weekdays = [
  { number: 1, name: 'Segunda-feira' },
  { number: 2, name: 'Terça-feira' },
  { number: 3, name: 'Quarta-feira' },
  { number: 4, name: 'Quinta-feira' },
  { number: 5, name: 'Sexta-feira' },
  { number: 6, name: 'Sábado' },
  { number: 7, name: 'Domingo' },
]

export const maximumPeriodsPerDay = 4

const minutesBetweenTimes = 15
const minutesPerDay = 24 * 60
const lastTime = minutesPerDay - minutesBetweenTimes
const quarterHour = /^([01]\d|2[0-3]):(00|15|30|45)$/

const quarterHourError = 'Escolha horas de 15 em 15 minutos.'
const endBeforeStartError = 'A hora de fim tem de ser depois da hora de início.'
const overlapError =
  'Este período sobrepõe-se a outro do mesmo dia ou começa quando ele acaba.'

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)

  return hours * 60 + minutes
}

function toTime(totalMinutes) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0')
  const minutes = String(totalMinutes % 60).padStart(2, '0')

  return `${hours}:${minutes}`
}

export const timeChoices = Array.from(
  { length: minutesPerDay / minutesBetweenTimes },
  (_, position) => toTime(position * minutesBetweenTimes),
)

function byStart(first, second) {
  return first.startsAt.localeCompare(second.startsAt)
}

export function toWeek(rows) {
  return Object.fromEntries(
    weekdays.map(({ number }) => [
      number,
      rows
        .filter((row) => row.weekday === number)
        .map((row) => ({
          startsAt: row.starts_at.slice(0, 5),
          endsAt: row.ends_at.slice(0, 5),
        }))
        .sort(byStart),
    ]),
  )
}

export function toPeriodRows(week) {
  return weekdays.flatMap(({ number }) =>
    week[number].map(({ startsAt, endsAt }) => ({
      weekday: number,
      starts_at: startsAt,
      ends_at: endsAt,
    })),
  )
}

export function suggestPeriod(periods) {
  if (periods.length === 0) return { startsAt: '09:00', endsAt: '13:00' }

  const latestEnd = Math.max(...periods.map(({ endsAt }) => toMinutes(endsAt)))
  const start = Math.min(latestEnd + 60, toMinutes('23:00'))

  return {
    startsAt: toTime(start),
    endsAt: toTime(Math.min(start + 4 * 60, lastTime)),
  }
}

function ownError({ startsAt, endsAt }) {
  if (!quarterHour.test(startsAt) || !quarterHour.test(endsAt)) {
    return quarterHourError
  }
  if (endsAt <= startsAt) return endBeforeStartError
  return undefined
}

function meetsAnEarlierPeriod(periods, position) {
  const period = periods[position]

  return periods.some((other, otherPosition) => {
    if (otherPosition === position || ownError(other)) return false

    const startsFirst =
      other.startsAt < period.startsAt ||
      (other.startsAt === period.startsAt && otherPosition < position)

    return startsFirst && other.endsAt >= period.startsAt
  })
}

export function periodErrors(periods) {
  return periods.map(
    (period, position) =>
      ownError(period) ??
      (meetsAnEarlierPeriod(periods, position) ? overlapError : undefined),
  )
}

export function weekErrors(week) {
  return Object.fromEntries(
    weekdays.map(({ number }) => [number, periodErrors(week[number])]),
  )
}

export function findFirstError(errors) {
  for (const { number } of weekdays) {
    const position = errors[number].findIndex(Boolean)

    if (position >= 0) return { weekday: number, position }
  }
  return null
}
