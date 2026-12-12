import { describe, expect, it } from 'vitest'
import { formatFreeTimeCount } from '@/lib/freeTimeCount'

describe('formatFreeTimeCount', () => {
  it('uses the singular for one time only', () => {
    expect(formatFreeTimeCount(1)).toBe('1 hora livre')
    expect(formatFreeTimeCount(5)).toBe('5 horas livres')
  })
})
