export function formatPrice(cents) {
  const fractionDigits = cents % 100 === 0 ? 0 : 2

  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(cents / 100)
}
