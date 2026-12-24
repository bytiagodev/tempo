import { deskBookingRules } from '@/lib/bookingRules'
import {
  hasPhysiotherapistChoice,
  listPhysiotherapistChoices,
  noPreference,
  physiotherapistsBehind,
} from '@/lib/physiotherapistChoice'
import { bookingWindow, findFreeSlotsOfAll } from '@/lib/slots'
import { addDaysToLisbonDay, lisbonDayOf } from '@/lib/time'

const daysLoadedAtOnce = 14
const minimumSearchCharacters = 3

export function deskWindow(now) {
  return bookingWindow(now, deskBookingRules)
}

export function closestDeskDay(lisbonDay, now) {
  const { firstDay, lastDay } = deskWindow(now)

  if (lisbonDay < firstDay) return firstDay
  return lisbonDay > lastDay ? lastDay : lisbonDay
}

export function lastDayToLoad(lisbonDay, now) {
  return closestDeskDay(
    addDaysToLisbonDay(lisbonDay, daysLoadedAtOnce - 1),
    now,
  )
}

export function deskPhysiotherapistChoices(physiotherapists) {
  return hasPhysiotherapistChoice(physiotherapists)
    ? listPhysiotherapistChoices(physiotherapists)
    : physiotherapists
}

export function firstPhysiotherapistChoiceId(physiotherapists, requestedId) {
  const choices = deskPhysiotherapistChoices(physiotherapists)
  const requested = choices.find(({ id }) => id === requestedId)

  return (requested ?? choices[0] ?? noPreference).id
}

export function findDeskTimes({
  service,
  physiotherapist,
  rows,
  lisbonDay,
  now,
  isOffered = () => true,
}) {
  const slots = findFreeSlotsOfAll({
    physiotherapists: physiotherapistsBehind(
      physiotherapist,
      rows.physiotherapists,
    ),
    openIntervals: rows.openIntervals,
    busyIntervals: rows.busyIntervals,
    durationMinutes: service.duration_minutes,
    now,
    rules: deskBookingRules,
  }).filter(isOffered)
  const nextSlot = slots.find((slot) => lisbonDayOf(slot) > lisbonDay)

  return {
    slots: slots.filter((slot) => lisbonDayOf(slot) === lisbonDay),
    nextFreeDay: nextSlot ? lisbonDayOf(nextSlot) : null,
  }
}

export function appointmentEnd(slot, service) {
  const start = Date.parse(slot)

  return start + service.duration_minutes * 60 * 1000
}

export function isSearchable(text) {
  return text.replace(/\s/g, '').length >= minimumSearchCharacters
}

export function patientFieldFor(searchText) {
  return /^[\s\d+.-]*$/.test(searchText) ? 'phone' : 'fullName'
}
