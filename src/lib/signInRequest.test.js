import { beforeEach, describe, expect, it, vi } from 'vitest'

const signInWithPasswordCall = vi.hoisted(() => vi.fn())

vi.mock('@/lib/supabase', () => ({
  supabase: { auth: { signInWithPassword: signInWithPasswordCall } },
}))

const { signInWithPassword } = await import('@/lib/signInRequest')

const details = { email: 'ana@example.com', password: 'segredo' }

describe('signInWithPassword', () => {
  beforeEach(() => {
    signInWithPasswordCall.mockReset()
  })

  it('passes the details to Supabase Auth and reports success', async () => {
    signInWithPasswordCall.mockResolvedValue({ error: null })

    expect(await signInWithPassword(details)).toBe('signed_in')
    expect(signInWithPasswordCall).toHaveBeenCalledWith(details)
  })

  it('reports wrong details only for invalid credentials', async () => {
    signInWithPasswordCall.mockResolvedValue({
      error: { code: 'invalid_credentials', status: 400 },
    })

    expect(await signInWithPassword(details)).toBe('wrong_details')
  })

  it.each([
    ['a rate limit', { code: 'over_request_rate_limit', status: 429 }],
    ['a server error', { status: 500 }],
  ])('reports a failure for %s', async (_name, error) => {
    signInWithPasswordCall.mockResolvedValue({ error })

    expect(await signInWithPassword(details)).toBe('failed')
  })

  it('reports a failure when the network throws', async () => {
    signInWithPasswordCall.mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await signInWithPassword(details)).toBe('failed')
  })
})
