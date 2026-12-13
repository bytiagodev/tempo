function linearChannel(hex, start) {
  const channel = parseInt(hex.slice(start, start + 2), 16) / 255
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(hex) {
  return (
    0.2126 * linearChannel(hex, 1) +
    0.7152 * linearChannel(hex, 3) +
    0.0722 * linearChannel(hex, 5)
  )
}

export function contrastRatio(firstHex, secondHex) {
  const luminances = [relativeLuminance(firstHex), relativeLuminance(secondHex)]
  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05)
}

export function formatContrast(ratio) {
  return (Math.floor(ratio * 100) / 100).toLocaleString('pt-PT', {
    minimumFractionDigits: 2,
  })
}
