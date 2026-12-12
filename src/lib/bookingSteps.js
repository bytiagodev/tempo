import { bookingPage } from '@/lib/publicPages'
import { findFreeSlots, groupSlotsByLisbonDay } from '@/lib/slots'
import { formatLisbonTime } from '@/lib/time'

export const bookingStepCount = 4

const serviceParameter = 'servico'
const dayParameter = 'dia'
const timeParameter = 'hora'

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
  const day = freeDays.find(
    ({ lisbonDay }) => lisbonDay === searchParams.get(dayParameter),
  )
  if (!day) return { step: 2, service, freeDays }

  const slot = day.slots.find(
    (freeSlot) =>
      formatLisbonTime(freeSlot) === searchParams.get(timeParameter),
  )
  if (!slot) return { step: 3, service, freeDays, day }

  return { step: 4, service, freeDays, day, slot }
}
