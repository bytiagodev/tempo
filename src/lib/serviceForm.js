const minimumPriceCents = 100
const maximumPriceCents = 100_000
const durationStepMinutes = 15
const maximumDurationMinutes = 120

export const durationChoices = Array.from(
  { length: maximumDurationMinutes / durationStepMinutes },
  (_, position) => (position + 1) * durationStepMinutes,
)

const pricePattern = /^(\d+)(?:[.,](\d{1,2}))?\s*€?$/

export function parsePrice(text) {
  const match = pricePattern.exec(text.trim())
  if (!match) return undefined

  const [, euros, decimals = ''] = match

  return Number(euros) * 100 + Number(decimals.padEnd(2, '0'))
}

export function formatPriceInput(cents) {
  const euros = Math.floor(cents / 100)
  const remainder = cents % 100

  return remainder === 0
    ? String(euros)
    : `${euros},${String(remainder).padStart(2, '0')}`
}

export function priceError(text) {
  if (!text.trim()) return 'Escreva o preço.'

  const cents = parsePrice(text)
  if (cents === undefined) {
    return 'Escreva o preço em euros, como 45 ou 45,50.'
  }
  if (cents < minimumPriceCents || cents > maximumPriceCents) {
    return 'O preço tem de estar entre 1 € e 1000 €.'
  }

  return undefined
}

export function toServiceValues(service) {
  return {
    priceCents: service.price_cents,
    durationMinutes: service.duration_minutes,
    isActive: service.active,
  }
}

export function toServiceDraft(service) {
  return {
    price: formatPriceInput(service.price_cents),
    durationMinutes: service.duration_minutes,
    isActive: service.active,
  }
}

const isBookableOnline = (service) => service.active && service.bookable_online

export function isLastBookableService(service, services) {
  return (
    isBookableOnline(service) &&
    !services.some(
      (other) => other.id !== service.id && isBookableOnline(other),
    )
  )
}

export function turningOffWarning(service) {
  const places = service.bookable_online
    ? 'na página de preços, na página inicial, na marcação online e na receção'
    : 'na página de preços'

  return `Ao guardar, deixa de aparecer ${places}. As consultas já marcadas mantêm-se.`
}
