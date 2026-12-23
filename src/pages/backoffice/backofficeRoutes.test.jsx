import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'

beforeAll(async () => {
  await Promise.all([
    import('@/pages/backoffice/BackofficeLayout'),
    import('@/pages/backoffice/BackofficeAccessError'),
    import('@/pages/backoffice/AgendaPage'),
    import('@/pages/backoffice/TimeOffPage'),
    import('@/pages/backoffice/WorkingHoursPage'),
    import('@/pages/backoffice/ServicesPage'),
  ])
}, 30000)

const admin = {
  status: 'staff',
  staff: { id: '1', fullName: 'Joana', role: 'admin' },
}
const reception = {
  status: 'staff',
  staff: { id: '2', fullName: 'Rita', role: 'rececao' },
}
const signedOut = { status: 'signed_out' }
const notStaff = { status: 'no_staff' }

function renderBackoffice(readStaffSession, path) {
  const pageLoader = vi.fn(() => ({
    dashboard: null,
    agenda: null,
    lisbonDay: '2026-12-18',
    today: '2026-12-18',
  }))
  const backoffice = createBackofficeRoutes(readStaffSession)
  backoffice.children = backoffice.children.map((child) => ({
    ...child,
    loader: pageLoader,
  }))
  const router = createMemoryRouter(
    [
      backoffice,
      { path: '/gestao/entrar', Component: () => <p>Página de entrada</p> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return { router, pageLoader }
}

function readerFor(session) {
  return vi.fn(async () => session)
}

describe('signed out', () => {
  it.each([
    ['/gestao', '/gestao/entrar'],
    [
      '/gestao/agenda?dia=2026-12-21',
      '/gestao/entrar?volta=%2Fgestao%2Fagenda%3Fdia%3D2026-12-21',
    ],
    ['/gestao/horario', '/gestao/entrar?volta=%2Fgestao%2Fhorario'],
    ['/gestao/servicos', '/gestao/entrar?volta=%2Fgestao%2Fservicos'],
    [
      '/gestao/pacientes/abc',
      '/gestao/entrar?volta=%2Fgestao%2Fpacientes%2Fabc',
    ],
    ['/gestao/ausencias', '/gestao/entrar?volta=%2Fgestao%2Fausencias'],
  ])(
    '%s goes to the sign-in page without running any page loader',
    async (path, expected) => {
      const { router, pageLoader } = renderBackoffice(
        readerFor(signedOut),
        path,
      )

      expect(await screen.findByText('Página de entrada')).toBeInTheDocument()
      expect(
        router.state.location.pathname + router.state.location.search,
      ).toBe(expected)
      expect(pageLoader).not.toHaveBeenCalled()
    },
  )

  it('also stops back and forward navigation after the session ended', async () => {
    let session = admin
    const { router, pageLoader } = renderBackoffice(
      vi.fn(async () => session),
      '/gestao/agenda',
    )
    await screen.findByRole('heading', { name: 'Agenda' })
    await act(() => router.navigate('/gestao/ausencias'))
    await screen.findByRole('heading', { name: 'Ausências' })
    pageLoader.mockClear()

    session = signedOut
    await act(() => router.navigate(-1))

    expect(await screen.findByText('Página de entrada')).toBeInTheDocument()
    expect(pageLoader).not.toHaveBeenCalled()
  })
})

describe('signed in without a staff row', () => {
  it('shows no access, stays on the address and runs no page loader', async () => {
    const { router, pageLoader } = renderBackoffice(
      readerFor(notStaff),
      '/gestao/agenda',
    )

    expect(
      await screen.findByRole('heading', { name: 'Sem acesso à gestão' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/gestao/agenda')
    expect(pageLoader).not.toHaveBeenCalled()
  })
})

describe('a failed access check', () => {
  it('offers to try again, and trying again opens the page', async () => {
    const readStaffSession = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue(reception)
    const { router, pageLoader } = renderBackoffice(
      readStaffSession,
      '/gestao/agenda',
    )

    const retry = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(pageLoader).not.toHaveBeenCalled()
    expect(router.state.location.pathname).toBe('/gestao/agenda')

    await userEvent.click(retry)

    expect(
      await screen.findByRole('heading', { name: 'Agenda' }),
    ).toBeInTheDocument()
  })
})

describe('roles', () => {
  it.each(['horario', 'servicos'])('lets the admin open %s', async (page) => {
    renderBackoffice(readerFor(admin), `/gestao/${page}`)

    expect(
      await screen.findByRole('heading', { level: 1 }),
    ).not.toHaveTextContent('Sem acesso')
    expect(screen.queryByText('Sem acesso a esta página')).toBeNull()
  })

  it.each(['horario', 'servicos'])(
    'shows reception the no access page on %s, without running its loader',
    async (page) => {
      const { pageLoader } = renderBackoffice(
        readerFor(reception),
        `/gestao/${page}`,
      )

      expect(
        await screen.findByRole('heading', {
          name: 'Sem acesso a esta página',
        }),
      ).toBeInTheDocument()
      expect(
        screen.getByText('Só a Joana pode abrir esta página.'),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'Voltar ao Painel' }),
      ).toHaveAttribute('href', '/gestao')
      expect(pageLoader).not.toHaveBeenCalled()
    },
  )

  it('lets reception open the other pages', async () => {
    renderBackoffice(readerFor(reception), '/gestao/ausencias')

    expect(
      await screen.findByRole('heading', { name: 'Ausências' }),
    ).toBeInTheDocument()
  })

  it('makes the name and role available from the layout loader', async () => {
    const { router } = renderBackoffice(readerFor(reception), '/gestao/agenda')
    await screen.findByRole('heading', { name: 'Agenda' })

    const layoutId = router.state.matches[0].route.id
    expect(router.state.loaderData[layoutId]).toEqual({
      staff: reception.staff,
    })
  })

  it('reads the person again on every navigation, so a switch shows no stale role', async () => {
    let session = admin
    const { router } = renderBackoffice(
      vi.fn(async () => session),
      '/gestao/agenda',
    )
    await screen.findByRole('heading', { name: 'Agenda' })

    session = reception
    await act(() => router.navigate('/gestao/horario'))

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Sem acesso a esta página' }),
      ).toBeInTheDocument(),
    )
  })
})
