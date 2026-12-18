import { describe, expect, it, vi } from 'vitest'
import { createStaffSessionReader } from '@/lib/staffSessionReader'

function createClient({ userResult, rowResult }) {
  const maybeSingle = vi.fn().mockResolvedValue(rowResult)
  const equals = vi.fn(() => ({ maybeSingle }))
  const select = vi.fn(() => ({ eq: equals }))
  const from = vi.fn(() => ({ select }))
  const getUser = vi.fn().mockResolvedValue(userResult)

  return { client: { auth: { getUser }, from }, from, select, equals }
}

const user = { id: 'user-1' }
const signedInUser = { data: { user }, error: null }

function authError(fields) {
  return Object.assign(new Error('auth'), fields)
}

describe('createStaffSessionReader', () => {
  it('returns the name and role from the own staff row', async () => {
    const { client, from, select, equals } = createClient({
      userResult: signedInUser,
      rowResult: { data: { full_name: 'Joana', role: 'admin' }, error: null },
    })

    const session = await createStaffSessionReader(client)()

    expect(session).toEqual({
      status: 'staff',
      staff: { id: 'user-1', fullName: 'Joana', role: 'admin' },
    })
    expect(from).toHaveBeenCalledWith('staff')
    expect(select).toHaveBeenCalledWith('full_name, role')
    expect(equals).toHaveBeenCalledWith('id', 'user-1')
  })

  it('ignores any role stored in the user metadata', async () => {
    const { client } = createClient({
      userResult: {
        data: { user: { ...user, user_metadata: { role: 'admin' } } },
        error: null,
      },
      rowResult: {
        data: { full_name: 'Rita', role: 'rececao' },
        error: null,
      },
    })

    const session = await createStaffSessionReader(client)()

    expect(session.staff.role).toBe('rececao')
  })

  it('is signed out when there is no session', async () => {
    const { client, from } = createClient({
      userResult: {
        data: { user: null },
        error: authError({ name: 'AuthSessionMissingError' }),
      },
    })

    expect(await createStaffSessionReader(client)()).toEqual({
      status: 'signed_out',
    })
    expect(from).not.toHaveBeenCalled()
  })

  it.each([401, 403, 404])(
    'is signed out when the server answers %i (expired or revoked)',
    async (status) => {
      const { client, from } = createClient({
        userResult: { data: { user: null }, error: authError({ status }) },
      })

      expect(await createStaffSessionReader(client)()).toEqual({
        status: 'signed_out',
      })
      expect(from).not.toHaveBeenCalled()
    },
  )

  it('is signed out when the answer has no user', async () => {
    const { client } = createClient({
      userResult: { data: { user: null }, error: null },
    })

    expect(await createStaffSessionReader(client)()).toEqual({
      status: 'signed_out',
    })
  })

  it.each([
    ['a network failure', { name: 'AuthRetryableFetchError', status: 0 }],
    ['a server failure', { status: 503 }],
    ['rate limiting', { status: 429 }],
    ['an unknown failure', {}],
  ])('throws on %s while checking the user', async (_label, fields) => {
    const { client } = createClient({
      userResult: { data: { user: null }, error: authError(fields) },
    })

    await expect(createStaffSessionReader(client)()).rejects.toThrow('auth')
  })

  it('has no staff access when the account has no staff row', async () => {
    const { client } = createClient({
      userResult: signedInUser,
      rowResult: { data: null, error: null },
    })

    expect(await createStaffSessionReader(client)()).toEqual({
      status: 'no_staff',
    })
  })

  it('has no staff access when the stored role is unknown', async () => {
    const { client } = createClient({
      userResult: signedInUser,
      rowResult: { data: { full_name: 'X', role: 'owner' }, error: null },
    })

    expect(await createStaffSessionReader(client)()).toEqual({
      status: 'no_staff',
    })
  })

  it('throws when the staff query fails, never granting access', async () => {
    const queryError = new Error('query failed')
    const { client } = createClient({
      userResult: signedInUser,
      rowResult: { data: null, error: queryError },
    })

    await expect(createStaffSessionReader(client)()).rejects.toBe(queryError)
  })
})
