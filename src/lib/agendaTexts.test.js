import { describe, expect, it } from 'vitest'
import { shortPersonName } from '@/lib/agendaTexts'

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
