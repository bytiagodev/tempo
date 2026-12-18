import { beforeEach, describe, expect, it, vi } from 'vitest'

const signInWithPassword = vi.hoisted(() => vi.fn())

vi.mock('@/lib/signInRequest', () => ({ signInWithPassword }))

const { createSignInAction } = await import('@/lib/signInAction')

const profiles = {
  admin: { email: 'admin@example.com', password: 'admin-secret' },
}

function requestWith(fields) {
  return {
    request: new Request('http://localhost/x', {
      method: 'POST',
      body: new URLSearchParams(fields),
    }),
  }
}

describe('createSignInAction', () => {
  beforeEach(() => {
    signInWithPassword.mockReset()
  })

  it('redirects to the backoffice after a successful sign-in', async () => {
    signInWithPassword.mockResolvedValue('signed_in')

    const response = await createSignInAction()(
      requestWith({ email: ' ana@example.com ', password: 'segredo' }),
    )

    expect(signInWithPassword).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'segredo',
    })
    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe('/gestao')
  })

  it('returns the outcome when the sign-in fails', async () => {
    signInWithPassword.mockResolvedValue('wrong_details')

    const result = await createSignInAction()(
      requestWith({ email: 'a@example.com', password: 'x' }),
    )

    expect(result).toEqual({ outcome: 'wrong_details' })
  })

  it('uses a known profile instead of typed details', async () => {
    signInWithPassword.mockResolvedValue('signed_in')

    await createSignInAction(profiles)(requestWith({ profile: 'admin' }))

    expect(signInWithPassword).toHaveBeenCalledWith(profiles.admin)
  })

  it('does not accept a profile the page does not have', async () => {
    signInWithPassword.mockResolvedValue('wrong_details')

    await createSignInAction()(requestWith({ profile: 'admin' }))
    await createSignInAction(profiles)(requestWith({ profile: '__proto__' }))

    expect(signInWithPassword).toHaveBeenNthCalledWith(1, {
      email: '',
      password: '',
    })
    expect(signInWithPassword).toHaveBeenNthCalledWith(2, {
      email: '',
      password: '',
    })
  })
})
