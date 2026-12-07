export const services = [
  {
    id: 'initial-assessment',
    name: 'Avaliação inicial',
    description: 'Conversa, observação e plano.',
    duration_minutes: 60,
    session_count: 1,
    price_cents: 4500,
    bookable_online: true,
  },
  {
    id: 'physiotherapy-session',
    name: 'Sessão de fisioterapia',
    description: 'Depois da avaliação.',
    duration_minutes: 45,
    session_count: 1,
    price_cents: 3500,
    bookable_online: true,
  },
  {
    id: 'ten-session-pack',
    name: 'Pack de 10 sessões',
    description: '',
    duration_minutes: 45,
    session_count: 10,
    price_cents: 32000,
    bookable_online: false,
  },
]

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
