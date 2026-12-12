import { bookingPage } from '@/lib/publicPages'
import { findFreeSlots, groupSlotsByLisbonDay } from '@/lib/slots'
import { formatLisbonTime, isLisbonDay, isTimeOfDay } from '@/lib/time'

export const bookingStepCount = 4
export const bookingConfirmationPath = `${bookingPage.path}/confirmada`

const serviceParameter = 'servico'
const dayParameter = 'dia'
const timeParameter = 'hora'

export function isBookingPath(pathname) {
  return pathname === bookingPage.path || pathname === bookingConfirmationPath
}

export function bookingPath({ serviceId, lisbonDay, time } = {}) {
  const choices = [
    [serviceParameter, serviceId],
    [dayParameter, lisbonDay],
    [timeParameter, time],
  ].filter(([, value]) => value)

  if (choices.length === 0) return bookingPage.path

  return `${bookingPage.path}?${new URLSearchParams(choices)}`
}

export function resolveBookingStep({
  searchParams,
  services,
  openIntervals,
  busyIntervals,
  now,
}) {
  const service = services.find(
    ({ id }) => id === searchParams.get(serviceParameter),
  )
  if (!service) return { step: 1 }

  const freeDays = groupSlotsByLisbonDay(
    findFreeSlots({
      openIntervals,
      busyIntervals,
      durationMinutes: service.duration_minutes,
      now,
    }),
  )
  const requestedDay = searchParams.get(dayParameter)
  const day = freeDays.find(({ lisbonDay }) => lisbonDay === requestedDay)
  if (!day) {
    const unavailableChoice = isLisbonDay(requestedDay) ? 'day' : undefined

    return { step: 2, service, freeDays, unavailableChoice }
  }

  const requestedTime = searchParams.get(timeParameter)
  const slot = day.slots.find(
    (freeSlot) => formatLisbonTime(freeSlot) === requestedTime,
  )
  if (!slot) {
    const unavailableChoice = isTimeOfDay(requestedTime) ? 'time' : undefined

    return { step: 3, service, freeDays, day, unavailableChoice }
  }

  return { step: 4, service, freeDays, day, slot }
}
