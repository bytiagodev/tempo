import {
  formatLisbonDay,
  formatLisbonDayWithYear,
  formatLisbonTime,
} from '@/lib/time'

export function dayTitle(lisbonDay, today) {
  const sameYear = lisbonDay.slice(0, 4) === today.slice(0, 4)

  return sameYear
    ? formatLisbonDay(lisbonDay)
    : formatLisbonDayWithYear(lisbonDay)
}

export function formatTimeRange({ start, end }) {
  return `${formatLisbonTime(start)}–${formatLisbonTime(end)}`
}

export function formatHourMark(millisecondsFromMidnight) {
  const hours = millisecondsFromMidnight / (60 * 60 * 1000)

  return `${String(hours).padStart(2, '0')}:00`
}

export function absencePeriod({ start, end, startsEarlier, endsLater }) {
  if (startsEarlier && endsLater) return 'todo o dia'
  if (startsEarlier) return `até às ${formatLisbonTime(end)}`
  if (endsLater) return `a partir das ${formatLisbonTime(start)}`
  return `das ${formatLisbonTime(start)} às ${formatLisbonTime(end)}`
}

export function absenceText(absence) {
  const subject = absence.wholeClinic ? 'Clínica fechada' : 'Ausente'
  const reason = absence.reason ? ` (${absence.reason})` : ''

  return `${subject} ${absencePeriod(absence)}${reason}`
}

function firstNameOf({ name }) {
  return name.split(' ')[0]
}

export function shortPersonName(person, people) {
  const firstName = firstNameOf(person)
  const shared = people.filter((other) => firstNameOf(other) === firstName)

  return shared.length > 1 ? person.name : firstName
}

export function personSummary({ state, hours, absences }) {
  if (state === 'inactive') return ['Já não está ativo']
  if (state === 'off') return ['Não trabalha neste dia']

  const own = absences.map(absenceText)
  if (state === 'absent') return own

  return [hours.map(formatTimeRange).join(', '), ...own]
}
