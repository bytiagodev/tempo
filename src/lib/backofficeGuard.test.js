import { RouterContextProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import {
  createBackofficeGuard,
  createSignedInRedirect,
  loadStaff,
  requirePageAccess,
  staffContext,
} from '@/lib/backofficeGuard'

const admin = { id: '1', fullName: 'Joana', role: 'admin' }
const reception = { id: '2', fullName: 'Rita', role: 'rececao' }

function callGuard(guard, url = 'http://localhost/gestao/agenda?dia=1') {
  const context = new RouterContextProvider()
  const outcome = guard({ request: new Request(url), context })
  return { context, outcome }
}

async function thrownBy(promise) {
  try {
    await promise
  } catch (thrown) {
    return thrown
  }
  return null
}

describe('createBackofficeGuard', () => {
  it('stores the staff member for the loaders and pages below', async () => {
    const guard = createBackofficeGuard(async () => ({
      status: 'staff',
      staff: admin,
    }))
    const { context, outcome } = callGuard(guard)

    await outcome

    expect(context.get(staffContext)).toEqual(admin)
  })

  it('redirects someone signed out to sign-in, keeping the page asked for', async () => {
    const guard = createBackofficeGuard(async () => ({ status: 'signed_out' }))
    const { context, outcome } = callGuard(guard)

    const thrown = await thrownBy(outcome)

    expect(thrown.status).toBe(302)
    expect(thrown.headers.get('Location')).toBe(
      '/gestao/entrar?volta=%2Fgestao%2Fagenda%3Fdia%3D1',
    )
    expect(context.get(staffContext)).toBeNull()
  })

  it('refuses an account without a staff row with a 403 and no redirect', async () => {
    const guard = createBackofficeGuard(async () => ({ status: 'no_staff' }))

    const thrown = await thrownBy(callGuard(guard).outcome)

    expect(thrown.type).toBe('DataWithResponseInit')
    expect(thrown.init.status).toBe(403)
    expect(thrown.data).toEqual({ reason: 'not_staff' })
  })

  it('turns a failed check into a retryable 503, never access or a sign-out', async () => {
    const guard = createBackofficeGuard(
      vi.fn().mockRejectedValue(new Error('network')),
    )
    const { context, outcome } = callGuard(guard)

    const thrown = await thrownBy(outcome)

    expect(thrown.init.status).toBe(503)
    expect(thrown.data).toEqual({ reason: 'check_failed' })
    expect(context.get(staffContext)).toBeNull()
  })
})

describe('requirePageAccess', () => {
  function contextFor(staff) {
    const context = new RouterContextProvider()
    context.set(staffContext, staff)
    return context
  }

  it('lets the admin through', () => {
    expect(() =>
      requirePageAccess('horario')({ context: contextFor(admin) }),
    ).not.toThrow()
  })

  it('refuses reception on an admin only page with a 403', () => {
    let thrown
    try {
      requirePageAccess('servicos')({ context: contextFor(reception) })
    } catch (error) {
      thrown = error
    }

    expect(thrown.init.status).toBe(403)
    expect(thrown.data).toEqual({ reason: 'admin_only', staff: reception })
  })

  it('lets reception through on a shared page', () => {
    expect(() =>
      requirePageAccess('agenda')({ context: contextFor(reception) }),
    ).not.toThrow()
  })
})

describe('loadStaff', () => {
  it('returns the stored staff member', () => {
    const context = new RouterContextProvider()
    context.set(staffContext, admin)

    expect(loadStaff({ context })).toEqual({ staff: admin })
  })
})

describe('createSignedInRedirect', () => {
  it('sends signed-in staff to the backoffice', async () => {
    const response = await createSignedInRedirect(async () => ({
      status: 'staff',
      staff: admin,
    }))()

    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe('/gestao')
  })

  it.each([[{ status: 'signed_out' }], [{ status: 'no_staff' }]])(
    'shows the form to %j, so there is no redirect loop',
    async (session) => {
      expect(await createSignedInRedirect(async () => session)()).toBeNull()
    },
  )

  it('shows the form when the check fails', async () => {
    const reader = vi.fn().mockRejectedValue(new Error('network'))

    expect(await createSignedInRedirect(reader)()).toBeNull()
  })
})
