import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, replace } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'

const admin = {
  status: 'staff',
  staff: { id: '1', fullName: 'Joana', role: 'admin' },
}
const reception = {
  status: 'staff',
  staff: { id: '2', fullName: 'Rita', role: 'rececao' },
}
const signedOut = { status: 'signed_out' }
const noStaffRow = { status: 'no_staff' }

beforeAll(async () => {
  await Promise.all([
    import('@/pages/backoffice/BackofficeLayout'),
    import('@/pages/backoffice/BackofficeAccessError'),
    import('@/pages/backoffice/BackofficeNotFoundPage'),
    import('@/pages/backoffice/DashboardPage'),
    import('@/pages/backoffice/AgendaPage'),
    import('@/pages/backoffice/PatientPage'),
    import('@/pages/backoffice/WorkingHoursPage'),
  ])
}, 30000)

function succeed() {
  return replace('/gestao/entrar')
}

const emptyDashboardLoader = async () => ({ dashboard: null })
const emptyAgendaLoader = async () => ({
  agenda: null,
  lisbonDay: '2026-12-18',
  today: '2026-12-18',
})

function renderBackoffice({
  session,
  path = '/gestao',
  signOutAction = vi.fn(succeed),
}) {
  const readStaffSession = vi.fn(async () => session)
  const router = createMemoryRouter(
    [
      createBackofficeRoutes(
        readStaffSession,
        emptyDashboardLoader,
        emptyAgendaLoader,
      ),
      { path: '/gestao/entrar', Component: () => <p>Página de entrada</p> },
      { path: '/gestao/sair', action: signOutAction },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return { router, readStaffSession, signOutAction }
}

function sidebarMenu() {
  return within(screen.getByRole('navigation', { name: 'Gestão' }))
}

function menuLabels() {
  return sidebarMenu()
    .getAllByRole('link')
    .map((link) => link.textContent)
}

async function findPageHeading(name) {
  return screen.findByRole('heading', { level: 1, name })
}

describe('menu by role', () => {
  it('shows the admin every page, in order', async () => {
    renderBackoffice({ session: admin })
    await findPageHeading('Painel')

    expect(menuLabels()).toEqual([
      'Painel',
      'Agenda',
      'Pacientes',
      'Ausências',
      'Horário',
      'Serviços',
    ])
  })

  it('leaves Horário and Serviços out of the menu for reception', async () => {
    renderBackoffice({ session: reception })
    await findPageHeading('Painel')

    expect(menuLabels()).toEqual(['Painel', 'Agenda', 'Pacientes', 'Ausências'])
  })

  it('names the signed-in person', async () => {
    renderBackoffice({ session: reception })
    await findPageHeading('Painel')

    expect(
      within(screen.getByRole('region', { name: 'Conta' })).getByText('Rita'),
    ).toBeInTheDocument()
  })
})

describe('the current page', () => {
  it.each([
    ['/gestao', 'Painel'],
    ['/gestao/agenda', 'Agenda'],
    ['/gestao/pacientes/abc', 'Pacientes'],
    ['/gestao/ausencias', 'Ausências'],
  ])('marks only %s as current', async (path, label) => {
    renderBackoffice({ session: admin, path })
    await screen.findByRole('heading', { level: 1 })

    const current = sidebarMenu()
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page')

    expect(current.map((link) => link.textContent)).toEqual([label])
  })

  it('moves the focus to the heading of the page after opening another one', async () => {
    renderBackoffice({ session: admin })
    await findPageHeading('Painel')

    await userEvent.click(sidebarMenu().getByRole('link', { name: 'Agenda' }))

    expect(await findPageHeading('Agenda')).toHaveFocus()
  })
})

describe('landmarks', () => {
  it('has a skip link to the content, a labelled menu and one main', async () => {
    renderBackoffice({ session: admin })
    await findPageHeading('Painel')

    expect(
      screen.getByRole('link', { name: 'Saltar para o conteúdo' }),
    ).toHaveAttribute('href', '#conteudo-gestao')
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getByRole('main')).toHaveAttribute('id', 'conteudo-gestao')
    expect(screen.getByRole('navigation', { name: 'Gestão' })).toBeVisible()
  })
})

describe('signing out', () => {
  it('goes to the sign-in page without a return address', async () => {
    const { router, signOutAction } = renderBackoffice({
      session: admin,
      path: '/gestao/agenda',
    })
    await findPageHeading('Agenda')

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))

    expect(await screen.findByText('Página de entrada')).toBeInTheDocument()
    expect(signOutAction).toHaveBeenCalledOnce()
    expect(router.state.location.pathname).toBe('/gestao/entrar')
    expect(router.state.location.search).toBe('')
  })

  it('does not leave a backoffice page to go back to', async () => {
    const { router } = renderBackoffice({
      session: admin,
      path: '/gestao/agenda',
    })
    await findPageHeading('Agenda')

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    await screen.findByText('Página de entrada')

    expect(router.state.historyAction).toBe('REPLACE')
  })

  it('says so and stays on the page when signing out fails', async () => {
    const { router } = renderBackoffice({
      session: admin,
      path: '/gestao/agenda',
      signOutAction: vi.fn(async () => ({ outcome: 'failed' })),
    })
    await findPageHeading('Agenda')

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Não foi possível sair. Tente de novo.',
      ),
    )
    expect(router.state.location.pathname).toBe('/gestao/agenda')
    expect(screen.getByRole('button', { name: 'Sair' })).toBeEnabled()
  })

  it('asks the layout to check the session again when the page comes back from the browser cache', async () => {
    let session = admin
    const readStaffSession = vi.fn(async () => session)
    const router = createMemoryRouter(
      [
        createBackofficeRoutes(
          readStaffSession,
          emptyDashboardLoader,
          emptyAgendaLoader,
        ),
        { path: '/gestao/entrar', Component: () => <p>Página de entrada</p> },
      ],
      { initialEntries: ['/gestao/agenda'] },
    )
    await act(async () => render(<RouterProvider router={router} />))
    await findPageHeading('Agenda')

    session = signedOut
    act(() => {
      fireEvent(
        window,
        Object.assign(new Event('pageshow'), { persisted: true }),
      )
    })

    expect(await screen.findByText('Página de entrada')).toBeInTheDocument()
  })

  it('leaves the page alone when it is shown for the first time', async () => {
    const { readStaffSession } = await act(async () =>
      renderBackoffice({ session: admin, path: '/gestao/agenda' }),
    )
    await findPageHeading('Agenda')
    const readsBefore = readStaffSession.mock.calls.length

    act(() => {
      fireEvent(
        window,
        Object.assign(new Event('pageshow'), { persisted: false }),
      )
    })

    expect(readStaffSession).toHaveBeenCalledTimes(readsBefore)
  })
})

describe('refusals inside the layout', () => {
  it('shows reception the no access page with the menu and the name', async () => {
    renderBackoffice({ session: reception, path: '/gestao/horario' })

    expect(
      await findPageHeading('Sem acesso a esta página'),
    ).toBeInTheDocument()
    expect(menuLabels()).toEqual(['Painel', 'Agenda', 'Pacientes', 'Ausências'])
    expect(
      within(screen.getByRole('region', { name: 'Conta' })).getByText('Rita'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Voltar ao Painel' }),
    ).toHaveAttribute('href', '/gestao')
  })

  it('offers only "Sair" to an account without a staff row', async () => {
    renderBackoffice({ session: noStaffRow, path: '/gestao/agenda' })

    expect(await findPageHeading('Sem acesso à gestão')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull()
    expect(
      screen.getAllByRole('button', { name: 'Sair' }).length,
    ).toBeGreaterThan(0)
  })

  it('lets an account without a staff row sign out', async () => {
    const { signOutAction } = renderBackoffice({
      session: noStaffRow,
      path: '/gestao/agenda',
    })
    await findPageHeading('Sem acesso à gestão')

    await userEvent.click(screen.getAllByRole('button', { name: 'Sair' })[0])

    expect(await screen.findByText('Página de entrada')).toBeInTheDocument()
    expect(signOutAction).toHaveBeenCalledOnce()
  })

  it('keeps "Tentar de novo" on a failed check, and offers "Sair" too', async () => {
    const readStaffSession = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue(admin)
    const router = createMemoryRouter(
      [
        createBackofficeRoutes(
          readStaffSession,
          emptyDashboardLoader,
          emptyAgendaLoader,
        ),
      ],
      { initialEntries: ['/gestao/agenda'] },
    )
    render(<RouterProvider router={router} />)

    const retry = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(
      screen.getAllByRole('button', { name: 'Sair' }).length,
    ).toBeGreaterThan(0)

    await userEvent.click(retry)

    expect(await findPageHeading('Agenda')).toBeInTheDocument()
    expect(menuLabels()).toContain('Horário')
  })
})

describe('an unknown address in the backoffice', () => {
  it('shows a backoffice 404 inside the layout for staff', async () => {
    const { router } = renderBackoffice({
      session: reception,
      path: '/gestao/nao-existe',
    })

    expect(await findPageHeading('Página não encontrada')).toBeInTheDocument()
    expect(menuLabels()).toEqual(['Painel', 'Agenda', 'Pacientes', 'Ausências'])
    expect(
      screen.getByRole('link', { name: 'Voltar ao Painel' }),
    ).toHaveAttribute('href', '/gestao')
    expect(router.state.location.pathname).toBe('/gestao/nao-existe')
  })

  it('goes to the sign-in page when signed out', async () => {
    renderBackoffice({ session: signedOut, path: '/gestao/nao-existe' })

    expect(await screen.findByText('Página de entrada')).toBeInTheDocument()
  })
})

describe('the menu on a phone', () => {
  function menuButton() {
    return screen.getByRole('button', { name: 'Menu' })
  }

  function menuDialog() {
    return screen.getByRole('dialog', { hidden: true })
  }

  async function openMenu() {
    renderBackoffice({ session: reception, path: '/gestao/agenda' })
    await findPageHeading('Agenda')
    const user = userEvent.setup()
    await user.click(menuButton())
    return user
  }

  it('opens a dialog with the same entries, the name and "Sair"', async () => {
    await openMenu()

    const dialog = within(menuDialog())
    const entries = within(
      dialog.getByRole('navigation', { name: 'Menu' }),
    ).getAllByRole('link')

    expect(menuButton()).toHaveAttribute('aria-expanded', 'true')
    expect(entries.map((link) => link.textContent)).toEqual([
      'Painel',
      'Agenda',
      'Pacientes',
      'Ausências',
    ])
    expect(dialog.getByText('Rita')).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Sair' })).toBeInTheDocument()
  })

  it('marks the current page in the dialog too', async () => {
    await openMenu()

    expect(
      within(menuDialog()).getByRole('link', { name: 'Agenda' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('closes with its close button', async () => {
    const user = await openMenu()

    await user.click(
      within(menuDialog()).getByRole('button', { name: 'Fechar' }),
    )

    expect(menuDialog()).not.toHaveAttribute('open')
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes on Escape', async () => {
    await openMenu()

    fireEvent(menuDialog(), new Event('cancel', { cancelable: true }))

    expect(menuDialog()).not.toHaveAttribute('open')
  })

  it('closes after following one of its links, and shows that page', async () => {
    const user = await openMenu()

    await user.click(
      within(menuDialog()).getByRole('link', { name: 'Pacientes' }),
    )

    expect(await findPageHeading(/Paciente/)).toBeInTheDocument()
    expect(menuDialog()).not.toHaveAttribute('open')
  })

  it('signs out from the dialog', async () => {
    const user = await openMenu()

    await user.click(within(menuDialog()).getByRole('button', { name: 'Sair' }))

    expect(await screen.findByText('Página de entrada')).toBeInTheDocument()
  })
})
