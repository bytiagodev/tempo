import { describe, expect, it } from 'vitest'
import { formatPrice } from '@/lib/money'

const noBreakSpace = ' '

describe('formatPrice', () => {
  it('writes whole euros without decimals', () => {
    expect(formatPrice(4500)).toBe(`45${noBreakSpace}€`)
    expect(formatPrice(0)).toBe(`0${noBreakSpace}€`)
  })

  it('writes two decimals with a comma when there are cents', () => {
    expect(formatPrice(3250)).toBe(`32,50${noBreakSpace}€`)
    expect(formatPrice(5)).toBe(`0,05${noBreakSpace}€`)
  })

  it('separates thousands the European Portuguese way', () => {
    expect(formatPrice(100000)).toBe(`1000${noBreakSpace}€`)
    expect(formatPrice(1250000)).toBe(`12${noBreakSpace}500${noBreakSpace}€`)
  })
})
