export function formatList(items) {
  return new Intl.ListFormat('pt-PT', {
    style: 'long',
    type: 'conjunction',
  }).format(items)
}
