import { beforeEach, describe, expect, it, vi } from 'vitest'

const signOutCall = vi.hoisted(() => vi.fn())
const getSessionCall = vi.hoisted(() => vi.fn())

vi.mock('@/lib/supabase', () => ({
  supabase: { auth: { signOut: signOutCall, getSession: getSessionCall } },
}))

const { signOutThisDevice } = await import('@/lib/signOutRequest')

const storedSession = { data: { session: { access_token: 'token' } } }
const noSession = { data: { session: null }, error: null }

describe('signOutThisDevice', () => {
  beforeEach(() => {
    signOutCall.mockReset()
    getSessionCall.mockReset()
  })

  it('signs out this device only, and reports success once nothing is stored', async () => {
    signOutCall.mockResolvedValue({ error: null })
    getSessionCall.mockResolvedValue(noSession)

    expect(await signOutThisDevice()).toBe('signed_out')
    expect(signOutCall).toHaveBeenCalledWith({ scope: 'local' })
  })

  it('still reports success when only the request to the server failed, because the session is gone from this device', async () => {
    signOutCall.mockResolvedValue({ error: { status: 500 } })
    getSessionCall.mockResolvedValue(noSession)

    expect(await signOutThisDevice()).toBe('signed_out')
  })

  it('still reports success when the call throws after removing the session', async () => {
    signOutCall.mockRejectedValue(new Error('subscriber failed'))
    getSessionCall.mockResolvedValue(noSession)

    expect(await signOutThisDevice()).toBe('signed_out')
  })

  it('reports a failure while the session is still stored', async () => {
    signOutCall.mockResolvedValue({ error: { status: 500 } })
    getSessionCall.mockResolvedValue(storedSession)

    expect(await signOutThisDevice()).toBe('failed')
  })

  it('reports a failure when the stored session cannot be read', async () => {
    signOutCall.mockResolvedValue({ error: null })
    getSessionCall.mockResolvedValue({
      data: { session: null },
      error: { status: 500 },
    })

    expect(await signOutThisDevice()).toBe('failed')
  })

  it('reports a failure when reading the stored session throws', async () => {
    signOutCall.mockResolvedValue({ error: null })
    getSessionCall.mockRejectedValue(new Error('storage'))

    expect(await signOutThisDevice()).toBe('failed')
  })
})
