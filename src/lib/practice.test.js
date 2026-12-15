import { describe, expect, it } from 'vitest'
import { formatAreasServed, formatOpeningPeriods } from '@/lib/practice'

describe('formatOpeningPeriods', () => {
  it('joins the morning and the afternoon', () => {
    const periods = [
      { opens: '9:00', closes: '13:00' },
      { opens: '14:30', closes: '19:30' },
    ]

    expect(formatOpeningPeriods(periods)).toBe('09:00–13:00 e 14:30–19:30')
  })

  it('says a day without periods is closed', () => {
    expect(formatOpeningPeriods([])).toBe('Encerrado')
  })
})

describe('formatAreasServed', () => {
  it('lists the areas served in Portuguese, with "e" before the last one', () => {
    expect(formatAreasServed()).toBe(
      'Pedroso, Seixezelo, Perosinho, Grijó, Sermonde e Serzedo',
    )
  })
})
