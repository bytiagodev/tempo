export function comparePackWithSingleSessions(pack, allServices) {
  if (pack.session_count < 2) return null

  const singleSession = allServices.find(
    (service) =>
      service.session_count === 1 &&
      service.duration_minutes === pack.duration_minutes,
  )
  if (!singleSession) return null

  const savingCents =
    singleSession.price_cents * pack.session_count - pack.price_cents
  if (savingCents <= 0) return null

  return {
    sessionPriceCents: Math.round(pack.price_cents / pack.session_count),
    savingCents,
  }
}
