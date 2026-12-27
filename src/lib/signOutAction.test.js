import { describe, expect, it, vi } from 'vitest'
import { createSignOutAction, signOutPath } from '@/lib/signOutAction'

describe('createSignOutAction', () => {
  it('sends the person to the sign-in page without a return address, replacing the entry', async () => {
    const action = createSignOutAction(
      vi.fn(async () => 'signed_out'),
      vi.fn(),
    )

    const response = await action()

    expect(response.headers.get('Location')).toBe('/gestao/entrar')
    expect(response.headers.has('X-Remix-Replace')).toBe(true)
  })

  it('forgets what was shown once signed out', async () => {
    const forgetWhatWasShown = vi.fn()

    await createSignOutAction(async () => 'signed_out', forgetWhatWasShown)()

    expect(forgetWhatWasShown).toHaveBeenCalledTimes(1)
  })

  it('reports a failure, goes nowhere and forgets nothing', async () => {
    const forgetWhatWasShown = vi.fn()
    const action = createSignOutAction(
      vi.fn(async () => 'failed'),
      forgetWhatWasShown,
    )

    expect(await action()).toEqual({ outcome: 'failed' })
    expect(forgetWhatWasShown).not.toHaveBeenCalled()
  })

  it('lives outside the guarded part of the backoffice', () => {
    expect(signOutPath).toBe('/gestao/sair')
  })
})
