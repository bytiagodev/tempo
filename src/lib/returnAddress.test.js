import { describe, expect, it } from 'vitest'
import { readReturnAddress, signInAddressFor } from '@/lib/returnAddress'

describe('readReturnAddress', () => {
  it.each([
    ['/gestao', '/gestao'],
    ['/gestao/agenda', '/gestao/agenda'],
    ['/gestao/agenda?dia=2026-12-21', '/gestao/agenda?dia=2026-12-21'],
    ['/gestao/pacientes/abc-123?x=1&y=2', '/gestao/pacientes/abc-123?x=1&y=2'],
    ['/gestao/agenda#topo', '/gestao/agenda'],
    ['/gestao/./agenda', '/gestao/agenda'],
  ])('keeps the internal address %s', (value, expected) => {
    expect(readReturnAddress(value)).toBe(expected)
  })

  it.each([
    ['//evil.example'],
    ['//evil.example/gestao'],
    ['///evil.example'],
    ['/\\evil.example'],
    ['\\\\evil.example'],
    ['/gestao\\..\\evil'],
    ['https://evil.example/gestao'],
    ['https://return-address.invalid/gestao/agenda'],
    ['http://localhost/gestao/agenda'],
    ['javascript:alert(1)'],
    ['%2F%2Fevil.example'],
    ['/%2Fevil.example'],
    ['/gestao/%2e%2e/%2e%2e/evil'],
    ['/gestao/../evil'],
    ['/gestaoextra'],
    ['/gestao%2Fagenda'],
    ['/GESTAO/agenda'],
    ['/\t/evil.example'],
    ['/gestao/agenda\n/evil'],
    ['/'],
    ['/marcar'],
    ['gestao/agenda'],
    [''],
    [null],
    [undefined],
    [42],
  ])('falls back to /gestao for %j', (value) => {
    expect(readReturnAddress(value)).toBe('/gestao')
  })

  it.each([
    ['/gestao/entrar'],
    ['/gestao/entrar/'],
    ['/gestao/ENTRAR'],
    ['/gestao/entrar?volta=/gestao/agenda'],
    ['/gestao/./entrar'],
  ])('never returns to the sign-in page itself: %s', (value) => {
    expect(readReturnAddress(value)).toBe('/gestao')
  })
})

describe('signInAddressFor', () => {
  it('goes to the plain sign-in page from the backoffice home', () => {
    expect(signInAddressFor('http://localhost:5173/gestao')).toBe(
      '/gestao/entrar',
    )
  })

  it('keeps the page and its query string', () => {
    expect(
      signInAddressFor('http://localhost:5173/gestao/agenda?dia=2026-12-21'),
    ).toBe('/gestao/entrar?volta=%2Fgestao%2Fagenda%3Fdia%3D2026-12-21')
  })
})
