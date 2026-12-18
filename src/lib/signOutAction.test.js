import { describe, expect, it, vi } from 'vitest'
import { createSignOutAction, signOutPath } from '@/lib/signOutAction'

describe('createSignOutAction', () => {
  it('sends the person to the sign-in page without a return address, replacing the entry', async () => {
    const action = createSignOutAction(vi.fn(async () => 'signed_out'))

    const response = await action()

    expect(response.headers.get('Location')).toBe('/gestao/entrar')
    expect(response.headers.has('X-Remix-Replace')).toBe(true)
  })

  it('reports a failure and goes nowhere', async () => {
    const action = createSignOutAction(vi.fn(async () => 'failed'))

    expect(await action()).toEqual({ outcome: 'failed' })
  })

  it('lives outside the guarded part of the backoffice', () => {
    expect(signOutPath).toBe('/gestao/sair')
  })
})
