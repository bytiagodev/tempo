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

  it('replaces the history entry instead of adding one', async () => {
    signInWithPassword.mockResolvedValue('signed_in')

    const response = await createSignInAction()(
      requestWith({ email: 'a@example.com', password: 'x' }),
    )

    expect(response.headers.get('X-Remix-Replace')).toBe('true')
  })

  it('returns to the page asked for, with its query string', async () => {
    signInWithPassword.mockResolvedValue('signed_in')

    const response = await createSignInAction()(
      requestWith({
        email: 'a@example.com',
        password: 'x',
        volta: '/gestao/agenda?dia=2026-12-21',
      }),
    )

    expect(response.headers.get('Location')).toBe(
      '/gestao/agenda?dia=2026-12-21',
    )
  })

  it.each([
    ['//evil.example'],
    ['https://evil.example/gestao'],
    ['/\\evil.example'],
    ['%2F%2Fevil.example'],
    ['/gestao/../evil'],
    ['/gestao/entrar'],
    [''],
  ])('ignores the hostile return address %j', async (volta) => {
    signInWithPassword.mockResolvedValue('signed_in')

    const response = await createSignInAction()(
      requestWith({ email: 'a@example.com', password: 'x', volta }),
    )

    expect(response.headers.get('Location')).toBe('/gestao')
  })

  it('sends a profile button to the backoffice home whatever the address', async () => {
    signInWithPassword.mockResolvedValue('signed_in')

    const response = await createSignInAction(profiles)(
      requestWith({ profile: 'admin', volta: '/gestao/agenda' }),
    )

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
