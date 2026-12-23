import { describe, expect, it } from 'vitest'
import { dayTitle, shortPersonName } from '@/lib/agendaTexts'

describe('dayTitle', () => {
  it('writes the year only when it is not this one', () => {
    expect(dayTitle('2026-12-31', '2026-12-18')).toBe(
      'quinta-feira, 31 de dezembro',
    )
    expect(dayTitle('2027-01-04', '2026-12-18')).toBe(
      'segunda-feira, 4 de janeiro de 2027',
    )
  })
})

describe('shortPersonName', () => {
  const joana = { name: 'Joana Sarmento' }
  const duarte = { name: 'Duarte Meireles' }

  it('is the first name', () => {
    expect(shortPersonName(joana, [joana, duarte])).toBe('Joana')
  })

  it('is the whole name when two people share the first one', () => {
    const namesake = { name: 'Joana Reis' }

    expect(shortPersonName(joana, [joana, namesake])).toBe('Joana Sarmento')
    expect(shortPersonName(namesake, [joana, namesake])).toBe('Joana Reis')
  })
})
