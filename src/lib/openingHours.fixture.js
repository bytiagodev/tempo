import { toOpeningHours } from '@/lib/openingHours'

function rowsOf(weekday, starts_at, ends_at) {
  return { weekday, starts_at, ends_at }
}

export const demoHourRows = [
  ...[1, 2, 3, 4, 5].flatMap((weekday) => [
    rowsOf(weekday, '09:00:00', '13:00:00'),
    rowsOf(weekday, '14:30:00', '19:30:00'),
  ]),
  rowsOf(6, '09:00:00', '13:00:00'),
]

export const demoHours = toOpeningHours(demoHourRows)
