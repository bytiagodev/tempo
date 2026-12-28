import { describe, expect, it } from 'vitest'
import { formatAreasServed } from '@/lib/practice'

describe('formatAreasServed', () => {
  it('lists the areas served in Portuguese, with "e" before the last one', () => {
    expect(formatAreasServed()).toBe(
      'Pedroso, Seixezelo, Perosinho, Grijó, Sermonde e Serzedo',
    )
  })
})
