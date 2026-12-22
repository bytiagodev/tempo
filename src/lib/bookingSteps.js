import {
  hasPhysiotherapistChoice,
  listPhysiotherapistChoices,
  noPreference,
  physiotherapistsBehind,
} from '@/lib/physiotherapistChoice'
import { bookingPage } from '@/lib/publicPages'
import { findFreeSlotsOfAll, groupSlotsByLisbonDay } from '@/lib/slots'
import { formatLisbonTime, isLisbonDay, isTimeOfDay } from '@/lib/time'

export const bookingConfirmationPath = `${bookingPage.path}/confirmada`

const serviceParameter = 'servico'
const physiotherapistParameter = 'fisioterapeuta'
const dayParameter = 'dia'
const timeParameter = 'hora'

const stepNames = ['service', 'physiotherapist', 'day', 'time', 'details']

export function isBookingPath(pathname) {
  return pathname === bookingPage.path || pathname === bookingConfirmationPath
}

export function bookingPath({
  serviceId,
  physiotherapistId,
  lisbonDay,
  time,
} = {}) {
  const choices = [
    [serviceParameter, serviceId],
    [physiotherapistParameter, physiotherapistId],
    [dayParameter, lisbonDay],
    [timeParameter, time],
  ].filter(([, value]) => value)

  if (choices.length === 0) return bookingPage.path

  return `${bookingPage.path}?${new URLSearchParams(choices)}`
}

function resolvePhysiotherapist({ requestedId, physiotherapists }) {
  if (hasPhysiotherapistChoice(physiotherapists)) {
    const chosenPhysiotherapist = listPhysiotherapistChoices(
      physiotherapists,
    ).find(({ id }) => id === requestedId)

    return {
      physiotherapist: chosenPhysiotherapist,
      chosenPhysiotherapist,
      isUnavailable: Boolean(requestedId) && !chosenPhysiotherapist,
    }
  }

  const physiotherapist = physiotherapists[0] ?? noPreference

  return {
    physiotherapist,
    isUnavailable:
      Boolean(requestedId) &&
      requestedId !== noPreference.id &&
      requestedId !== physiotherapist.id,
  }
}

export function resolveBookingStep({
  searchParams,
  services,
  physiotherapists,
  openIntervals,
  busyIntervals,
  now,
}) {
  const shownStepNames = hasPhysiotherapistChoice(physiotherapists)
    ? stepNames
    : stepNames.filter((stepName) => stepName !== 'physiotherapist')

  function stopAt(stepName, choices) {
    return {
      stepName,
      step: shownStepNames.indexOf(stepName) + 1,
      stepCount: shownStepNames.length,
      ...choices,
    }
  }

  const service = services.find(
    ({ id }) => id === searchParams.get(serviceParameter),
  )
  if (!service) return stopAt('service')

  const requestedDay = searchParams.get(dayParameter)
  const requestedTime = searchParams.get(timeParameter)
  const { physiotherapist, chosenPhysiotherapist, isUnavailable } =
    resolvePhysiotherapist({
      requestedId: searchParams.get(physiotherapistParameter),
      physiotherapists,
    })
  if (!physiotherapist) {
    return stopAt('physiotherapist', {
      service,
      requestedDay,
      requestedTime,
      unavailableChoice: isUnavailable ? 'physiotherapist' : undefined,
    })
  }

  const freeDays = groupSlotsByLisbonDay(
    findFreeSlotsOfAll({
      physiotherapists: physiotherapistsBehind(
        physiotherapist,
        physiotherapists,
      ),
      openIntervals,
      busyIntervals,
      durationMinutes: service.duration_minutes,
      now,
    }),
  )
  const choices = { service, physiotherapist, chosenPhysiotherapist, freeDays }
  if (isUnavailable) {
    return stopAt('day', {
      ...choices,
      unavailableChoice: 'formerPhysiotherapist',
    })
  }

  const day = freeDays.find(({ lisbonDay }) => lisbonDay === requestedDay)
  if (!day) {
    const unavailableChoice = isLisbonDay(requestedDay) ? 'day' : undefined

    return stopAt('day', { ...choices, unavailableChoice })
  }

  const slot = day.slots.find(
    (freeSlot) => formatLisbonTime(freeSlot) === requestedTime,
  )
  if (!slot) {
    const unavailableChoice = isTimeOfDay(requestedTime) ? 'time' : undefined

    return stopAt('time', { ...choices, day, unavailableChoice })
  }

  return stopAt('details', { ...choices, day, slot })
}
