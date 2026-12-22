const outcomesThatChangeAvailability = [
  'slot_unavailable',
  'physiotherapist_unavailable',
  'service_unavailable',
]

export function shouldReloadBooking({ actionResult, defaultShouldRevalidate }) {
  if (!actionResult) return defaultShouldRevalidate

  return outcomesThatChangeAvailability.includes(actionResult.outcome)
}
