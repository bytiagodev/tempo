import { formatLisbonTime } from '@/lib/time'

export function formatTimeRange({ start, end }) {
  return `${formatLisbonTime(start)}–${formatLisbonTime(end)}`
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

export function personSummary({ state, hours, absences }) {
  if (state === 'inactive') return ['Já não está ativo']
  if (state === 'off') return ['Não trabalha neste dia']

  const own = absences.map(absenceText)
  if (state === 'absent') return own

  return [hours.map(formatTimeRange).join(', '), ...own]
}
