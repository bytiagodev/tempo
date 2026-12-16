import { describe, expect, it } from 'vitest'
import { contrastRatio, formatContrast } from '@/lib/contrast'

describe('contrastRatio', () => {
  it('goes from 1 for equal colours to 21 for black on white', () => {
    expect(contrastRatio('#f4a9b8', '#f4a9b8')).toBe(1)
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21)
  })

  it('does not depend on which colour is the text', () => {
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.478, 3)
    expect(contrastRatio('#ffffff', '#777777')).toBeCloseTo(4.478, 3)
  })
})

describe('formatContrast', () => {
  it('rounds down, so a near miss never shows as a pass', () => {
    expect(formatContrast(4.499)).toBe('4,49')
    expect(formatContrast(3)).toBe('3,00')
  })
})
