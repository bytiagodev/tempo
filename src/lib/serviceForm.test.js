import { describe, expect, it } from 'vitest'
import {
  durationChoices,
  formatPriceInput,
  isLastBookableService,
  parsePrice,
  priceError,
  turningOffWarning,
} from '@/lib/serviceForm'

describe('parsePrice', () => {
  it.each([
    ['45', 4500],
    ['45,50', 4550],
    ['45.50', 4550],
    ['45,5', 4550],
    ['45,05', 4505],
    [' 45 € ', 4500],
    ['45€', 4500],
    ['1', 100],
    ['1000', 100000],
    ['0,99', 99],
    ['1,15', 115],
    ['19,99', 1999],
    ['35,29', 3529],
    ['045', 4500],
  ])('reads %s as %i cents', (text, cents) => {
    expect(parsePrice(text)).toBe(cents)
  })

  it.each([
    '',
    'quarenta',
    '45,',
    ',50',
    '45,505',
    '1.000',
    '1 000',
    '-45',
    '+45',
    '45 euros',
    '4e3',
    '45,5,0',
  ])('does not read "%s"', (text) => {
    expect(parsePrice(text)).toBeUndefined()
  })
})

describe('formatPriceInput', () => {
  it.each([
    [4500, '45'],
    [4550, '45,50'],
    [4505, '45,05'],
    [100000, '1000'],
  ])('writes %i cents as %s', (cents, text) => {
    expect(formatPriceInput(cents)).toBe(text)
  })
})

describe('priceError', () => {
  it('accepts the limits', () => {
    expect(priceError('1')).toBeUndefined()
    expect(priceError('1000')).toBeUndefined()
  })

  it.each([
    ['', 'Escreva o preço.'],
    ['   ', 'Escreva o preço.'],
    ['muito', 'Escreva o preço em euros, como 45 ou 45,50.'],
    ['0,99', 'O preço tem de estar entre 1 € e 1000 €.'],
    ['1000,01', 'O preço tem de estar entre 1 € e 1000 €.'],
    ['99999999999999999999', 'O preço tem de estar entre 1 € e 1000 €.'],
  ])('refuses "%s"', (text, message) => {
    expect(priceError(text)).toBe(message)
  })
})

it('offers quarter hours from 15 to 120 minutes', () => {
  expect(durationChoices).toEqual([15, 30, 45, 60, 75, 90, 105, 120])
})

describe('isLastBookableService', () => {
  const assessment = { id: '1', active: true, bookable_online: true }
  const session = { id: '2', active: true, bookable_online: true }
  const pack = { id: '3', active: true, bookable_online: false }

  it('is false while another can be booked online', () => {
    expect(isLastBookableService(assessment, [assessment, session, pack])).toBe(
      false,
    )
  })

  it('is true when only a pack stays besides it', () => {
    const services = [{ ...assessment, active: false }, session, pack]

    expect(isLastBookableService(session, services)).toBe(true)
  })

  it('is never true for a service that is off or not booked online', () => {
    expect(isLastBookableService(pack, [pack])).toBe(false)
    expect(
      isLastBookableService({ ...assessment, active: false }, [assessment]),
    ).toBe(false)
  })
})

describe('turningOffWarning', () => {
  it('names booking and the desk for a service booked online', () => {
    expect(turningOffWarning({ bookable_online: true })).toBe(
      'Ao guardar, deixa de aparecer na página de preços, na página inicial, na marcação online e na receção. As consultas já marcadas mantêm-se.',
    )
  })

  it('names only the prices page for a pack', () => {
    expect(turningOffWarning({ bookable_online: false })).toBe(
      'Ao guardar, deixa de aparecer na página de preços. As consultas já marcadas mantêm-se.',
    )
  })
})
