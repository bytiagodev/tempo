import { dayTitle } from '@/lib/agendaTexts'
import {
  addDaysToLisbonDay,
  formatLisbonDayRange,
  formatLisbonTime,
  isLisbonDay,
  lisbonDayOf,
  lisbonDayRange,
  lisbonInstant,
} from '@/lib/time'

export const wholeClinic = 'clinic'
export const wholeClinicName = 'Toda a clínica'

// The same limits and reasons as public.add_time_off: change both together.
export const maximumAbsenceDays = 180
export const maximumDaysAhead = 365
const physiotherapistReasons = ['Férias', 'Formação', 'Outro']
const clinicReasons = ['Feriado', 'Férias da clínica', 'Outro']

const missingDayError = 'Escolha o dia.'

export function reasonsFor(who) {
  return who === wholeClinic ? clinicReasons : physiotherapistReasons
}

export function newAbsenceDraft(now, who) {
  const today = lisbonDayOf(now)

  return {
    who,
    firstDay: today,
    lastDay: today,
    isAllDay: true,
    startTime: '09:00',
    endTime: '13:00',
    reason: reasonsFor(who)[0],
  }
}

export function changeAbsenceDraft(draft, change) {
  const changed = { ...draft, ...change }
  const reasons = reasonsFor(changed.who)

  if (!reasons.includes(changed.reason)) changed.reason = reasons[0]

  const lastDayFollows =
    'firstDay' in change &&
    (!draft.lastDay ||
      draft.lastDay === draft.firstDay ||
      (isLisbonDay(changed.firstDay) && draft.lastDay < changed.firstDay))

  if (lastDayFollows) changed.lastDay = changed.firstDay

  return changed
}

export function hasTimes({ isAllDay, firstDay, lastDay }) {
  return !isAllDay && firstDay === lastDay
}

export function selectableDays({ firstDay }, now) {
  const today = lisbonDayOf(now)
  const lastFirstDay = addDaysToLisbonDay(today, maximumDaysAhead)
  const earliestLastDay = isLisbonDay(firstDay) ? firstDay : today

  return {
    firstDay: { min: today, max: lastFirstDay },
    lastDay: {
      min: earliestLastDay,
      max: addDaysToLisbonDay(earliestLastDay, maximumAbsenceDays - 1),
    },
  }
}

function firstDayError(firstDay, today) {
  if (!isLisbonDay(firstDay)) return missingDayError
  if (firstDay < today) return 'O primeiro dia não pode ser anterior a hoje.'
  if (firstDay > addDaysToLisbonDay(today, maximumDaysAhead)) {
    return `O primeiro dia pode ser, no máximo, daqui a ${maximumDaysAhead} dias.`
  }
  return undefined
}

function lastDayError({ firstDay, lastDay }) {
  if (!isLisbonDay(lastDay)) return missingDayError
  if (!isLisbonDay(firstDay)) return undefined
  if (lastDay < firstDay) {
    return 'O último dia não pode ser anterior ao primeiro.'
  }
  if (lastDay > addDaysToLisbonDay(firstDay, maximumAbsenceDays - 1)) {
    return `Uma ausência tem no máximo ${maximumAbsenceDays} dias. Para mais tempo, adicione outra.`
  }
  return undefined
}

function endTimeError(draft, now) {
  if (!hasTimes(draft) || !isLisbonDay(draft.firstDay)) return undefined
  if (draft.endTime <= draft.startTime) {
    return 'A hora de fim tem de ser depois da hora de início.'
  }
  if (lisbonInstant(draft.firstDay, draft.endTime) <= new Date(now)) {
    return 'Estas horas já passaram.'
  }
  return undefined
}

export function absenceErrors(draft, now) {
  return {
    firstDay: firstDayError(draft.firstDay, lisbonDayOf(now)),
    lastDay: lastDayError(draft),
    endTime: endTimeError(draft, now),
  }
}

export function toAbsenceDetails(timeOffId, draft) {
  const timed = hasTimes(draft)

  return {
    timeOffId,
    physiotherapistId: draft.who === wholeClinic ? null : draft.who,
    firstDay: draft.firstDay,
    lastDay: draft.lastDay,
    startTime: timed ? draft.startTime : null,
    endTime: timed ? draft.endTime : null,
    reason: draft.reason,
  }
}

function capitalise(text) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function isLisbonMidnight(instant) {
  const { dayStart } = lisbonDayRange(lisbonDayOf(instant))

  return dayStart.getTime() === new Date(instant).getTime()
}

export function absencePeriodText(startsAt, endsAt, today) {
  const firstDay = lisbonDayOf(startsAt)

  if (isLisbonMidnight(startsAt) && isLisbonMidnight(endsAt)) {
    const lastDay = addDaysToLisbonDay(lisbonDayOf(endsAt), -1)

    return capitalise(
      firstDay === lastDay
        ? dayTitle(firstDay, today)
        : formatLisbonDayRange(firstDay, lastDay, today),
    )
  }

  const lastDay = lisbonDayOf(endsAt)
  const startTime = formatLisbonTime(startsAt)
  const endTime = formatLisbonTime(endsAt)

  return capitalise(
    firstDay === lastDay
      ? `${dayTitle(firstDay, today)}, das ${startTime} às ${endTime}`
      : `${dayTitle(firstDay, today)} às ${startTime} a ${dayTitle(lastDay, today)} às ${endTime}`,
  )
}

export function toAbsenceList(rows, physiotherapists, now) {
  const today = lisbonDayOf(now)
  const names = new Map(
    physiotherapists.map(({ id, full_name: name }) => [id, name]),
  )

  return rows
    .filter((row) => new Date(row.ends_at) > new Date(now))
    .map((row) => ({
      id: row.id,
      period: absencePeriodText(row.starts_at, row.ends_at, today),
      who: row.physiotherapist_id
        ? names.get(row.physiotherapist_id)
        : wholeClinicName,
      reason: row.reason,
    }))
}
