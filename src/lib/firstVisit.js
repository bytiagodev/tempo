import { bookingPath } from '@/lib/bookingSteps'
import { noPreference } from '@/lib/physiotherapistChoice'
import { assessmentServiceId } from '@/lib/services'
import { findFreeSlotsOfAll, groupSlotsByLisbonDay } from '@/lib/slots'
import { formatLisbonTime, formatUpcomingLisbonDay } from '@/lib/time'

const offeredDayCount = 3

export const homeDataUnavailable = {
  services: [],
  offersPack: true,
  firstVisit: { freeTimes: [] },
}

function describeFreeTime({ service, lisbonDay, slot, now }) {
  const time = formatLisbonTime(slot)

  return {
    slot,
    dayLabel: formatUpcomingLisbonDay(lisbonDay, now),
    time,
    path: bookingPath({
      serviceId: service.id,
      physiotherapistId: noPreference.id,
      lisbonDay,
      time,
    }),
  }
}

export function findFirstVisitTimes({ service, availability, now }) {
  const freeSlots = findFreeSlotsOfAll({
    ...availability,
    durationMinutes: service.duration_minutes,
    now,
  })

  return groupSlotsByLisbonDay(freeSlots)
    .slice(0, offeredDayCount)
    .map(({ lisbonDay, slots: [slot] }) =>
      describeFreeTime({ service, lisbonDay, slot, now }),
    )
}

export function resolveFirstVisit({ services, availability, now }) {
  const service = services?.find(({ id }) => id === assessmentServiceId)
  const freeTimes =
    service && availability
      ? findFirstVisitTimes({ service, availability, now })
      : []

  return { service, freeTimes }
}
