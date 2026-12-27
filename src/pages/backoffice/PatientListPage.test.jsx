import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'
import { patientListRequestPath } from '@/lib/patientList'
import { createPatientListAction } from '@/lib/patientListAction'
import { createPatientListMemory } from '@/lib/patientListMemory'
import { createSignOutAction, signOutPath } from '@/lib/signOutAction'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'

const pagePath = '/gestao/pacientes'
const maria = {
  id: 'maria',
  full_name: 'Maria Silva',
  phone: '912345678',
  next_appointment_start: '2030-05-07T09:00:00+00:00',
}
const rui = {
  id: 'rui',
  full_name: 'Rui Costa',
  phone: '936111222',
  next_appointment_start: null,
}

beforeAll(async () => {
  await Promise.all([
    import('@/pages/backoffice/BackofficeLayout'),
    import('@/pages/backoffice/BackofficeAccessError'),
    import('@/pages/backoffice/PatientListPage'),
    import('@/pages/backoffice/PatientPage'),
  ])
}, 30000)

function listed(patients, { total = patients.length, page = 1 } = {}) {
  return {
    outcome: 'patients_listed',
    patients,
    total,
    page,
    pageSize: 25,
  }
}

function createFetch(answer = () => listed([maria, rui])) {
  return vi.fn(async (asked) => answer(asked))
}

function recordOfTheOpenedPatient({ params }) {
  const patient = { fullName: `Paciente ${params.id}`, phone: '912345678' }

  return { outcome: 'found', record: { patient, appointments: [] } }
}

function openPage({
  fetchPatientPage = createFetch(),
  path = pagePath,
  isOnline = () => true,
  memory = createPatientListMemory(),
} = {}) {
  const readStaffSession = vi.fn(async () => {
    if (!isOnline()) throw new Error('network')
    return {
      status: 'staff',
      staff: { id: '1', fullName: 'Rita', role: 'rececao' },
    }
  })
  const router = createMemoryRouter(
    [
      createBackofficeRoutes(
        readStaffSession,
        () => null,
        () => null,
        undefined,
        undefined,
        memory,
        recordOfTheOpenedPatient,
      ),
      {
        path: signOutPath,
        action: createSignOutAction(
          async () => 'signed_out',
          memory.forgetEverything,
        ),
      },
      { path: '/gestao/entrar', Component: () => <p>Página de entrada</p> },
      {
        path: patientListRequestPath,
        action: createPatientListAction(fetchPatientPage),
      },
    ],
    { dataStrategy: loadNeededRoutes, initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)

  return { router, fetchPatientPage, readStaffSession }
}

function searchBox() {
  return screen.getByRole('searchbox', {
    name: 'Procurar por nome ou telemóvel',
  })
}

function rows() {
  return within(
    screen.getByRole('list', { name: 'Lista de pacientes' }),
  ).getAllByRole('link')
}

async function findList() {
  return screen.findByRole(
    'list',
    { name: 'Lista de pacientes' },
    { timeout: 20000 },
  )
}

function addressOf(router) {
  return router.state.location.pathname + router.state.location.search
}

const lastAsked = (fetchPatientPage) => fetchPatientPage.mock.lastCall[0]

describe('the list', () => {
  it('offers to add a patient', async () => {
    openPage()
    await findList()

    expect(screen.getByRole('link', { name: 'Novo paciente' })).toHaveAttribute(
      'href',
      '/gestao/pacientes/novo',
    )
  })

  it('shows name, mobile and next appointment, and links to the record', async () => {
    openPage()
    await findList()

    const [mariaRow, ruiRow] = rows()
    expect(mariaRow).toHaveTextContent('Maria Silva')
    expect(mariaRow).toHaveTextContent('912 345 678')
    expect(mariaRow).toHaveTextContent('7 de maio, 10:00')
    expect(mariaRow).toHaveAttribute('href', '/gestao/pacientes/maria')
    expect(ruiRow).toHaveTextContent('Sem consulta marcada')
    expect(screen.getByText('2 pacientes')).toBeInTheDocument()
  })

  it('asks for everyone, by name, on the first page', async () => {
    const { fetchPatientPage } = openPage()
    await findList()

    expect(lastAsked(fetchPatientPage)).toEqual({
      searchText: '',
      filter: 'all',
      sort: 'name',
      page: 1,
    })
  })

  it.each([
    ['', 'Ainda não há pacientes.'],
    ['?filtro=com-consulta', 'Nenhum paciente com consulta marcada.'],
    ['?filtro=sem-consulta', 'Nenhum paciente sem consulta marcada.'],
  ])('says why it is empty at %s', async (query, text) => {
    openPage({
      fetchPatientPage: createFetch(() => listed([])),
      path: pagePath + query,
    })

    expect(
      await screen.findByText(text, {}, { timeout: 20000 }),
    ).toBeInTheDocument()
  })
})

describe('the search', () => {
  it('searches after a pause, from 3 characters, and never writes the address', async () => {
    const { router, fetchPatientPage } = openPage()
    await findList()
    const asksBefore = fetchPatientPage.mock.calls.length

    await userEvent.type(searchBox(), 'Ma')
    expect(fetchPatientPage).toHaveBeenCalledTimes(asksBefore)

    await userEvent.type(searchBox(), 'ria')
    await waitFor(() =>
      expect(lastAsked(fetchPatientPage).searchText).toBe('Maria'),
    )
    expect(addressOf(router)).toBe(pagePath)
  })

  it('says when nobody is found, and offers everyone when a filter is on', async () => {
    const fetchPatientPage = createFetch(({ searchText }) =>
      listed(searchText ? [] : [maria]),
    )
    const { router } = openPage({
      fetchPatientPage,
      path: `${pagePath}?filtro=sem-consulta`,
    })
    await findList()

    await userEvent.type(searchBox(), 'Zulmira{Enter}')

    expect(
      await screen.findByText('Nenhum paciente encontrado.'),
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('link', { name: 'Procurar em todos os pacientes' }),
    )
    await waitFor(() => expect(addressOf(router)).toBe(pagePath))
    expect(searchBox()).toHaveValue('Zulmira')
  })

  it('goes back to the first page', async () => {
    const fetchPatientPage = createFetch(({ page }) =>
      listed([maria], { total: 60, page }),
    )
    const { router } = openPage({
      fetchPatientPage,
      path: `${pagePath}?pagina=3`,
    })
    await findList()

    await userEvent.type(searchBox(), 'Maria{Enter}')

    await waitFor(() => expect(addressOf(router)).toBe(pagePath))
    await waitFor(() =>
      expect(lastAsked(fetchPatientPage)).toMatchObject({
        searchText: 'Maria',
        page: 1,
      }),
    )
  })

  it('is still there after opening a record and going back', async () => {
    const { router, fetchPatientPage } = openPage()
    await findList()
    await userEvent.type(searchBox(), 'Maria{Enter}')
    await waitFor(() =>
      expect(lastAsked(fetchPatientPage).searchText).toBe('Maria'),
    )

    await userEvent.click(rows()[0])
    await screen.findByRole('heading', { level: 1, name: 'Paciente maria' })
    await act(() => router.navigate(-1))

    await findList()
    expect(searchBox()).toHaveValue('Maria')
    await waitFor(() =>
      expect(lastAsked(fetchPatientPage).searchText).toBe('Maria'),
    )
  })

  it('never lets a late answer replace a newer one', async () => {
    const waiting = new Map()
    const fetchPatientPage = vi.fn(
      ({ searchText }) =>
        new Promise((resolve) => {
          if (!searchText) resolve(listed([maria, rui]))
          waiting.set(searchText, resolve)
        }),
    )
    openPage({ fetchPatientPage })
    await findList()

    await userEvent.type(searchBox(), 'Maria{Enter}')
    await waitFor(() => expect(waiting.has('Maria')).toBe(true))
    await userEvent.clear(searchBox())
    await userEvent.type(searchBox(), 'Rui{Enter}')
    await waitFor(() => expect(waiting.has('Rui')).toBe(true))

    await act(async () => waiting.get('Rui')(listed([rui])))
    await act(async () => waiting.get('Maria')(listed([maria])))

    await waitFor(() => expect(rows()).toHaveLength(1))
    expect(rows()[0]).toHaveTextContent('Rui Costa')
  })
})

describe('the filter, the order and the pages', () => {
  it('live in the address and return to the first page', async () => {
    const fetchPatientPage = createFetch(({ page }) =>
      listed([maria], { total: 60, page }),
    )
    const { router } = openPage({
      fetchPatientPage,
      path: `${pagePath}?pagina=2`,
    })
    await findList()

    await userEvent.click(
      screen.getByRole('link', { name: 'Com consulta marcada' }),
    )
    await waitFor(() =>
      expect(addressOf(router)).toBe(`${pagePath}?filtro=com-consulta`),
    )

    await userEvent.click(
      screen.getByRole('link', { name: 'Próxima consulta' }),
    )
    await waitFor(() =>
      expect(addressOf(router)).toBe(
        `${pagePath}?filtro=com-consulta&ordem=proxima-consulta`,
      ),
    )

    await userEvent.click(screen.getByRole('link', { name: 'Seguinte' }))
    await waitFor(() =>
      expect(lastAsked(fetchPatientPage)).toEqual({
        searchText: '',
        filter: 'with_next',
        sort: 'next_appointment',
        page: 2,
      }),
    )
    expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Anterior' })).toBeInTheDocument()
  })

  it('falls back quietly from bad values', async () => {
    const { fetchPatientPage } = openPage({
      path: `${pagePath}?filtro=x&ordem=y&pagina=-1`,
    })
    await findList()

    expect(lastAsked(fetchPatientPage)).toEqual({
      searchText: '',
      filter: 'all',
      sort: 'name',
      page: 1,
    })
  })

  it('corrects a page past the end to the last one', async () => {
    const fetchPatientPage = createFetch(() =>
      listed([maria], { total: 60, page: 3 }),
    )
    const { router } = openPage({
      fetchPatientPage,
      path: `${pagePath}?pagina=40`,
    })

    await findList()
    await waitFor(() => expect(addressOf(router)).toBe(`${pagePath}?pagina=3`))
    expect(screen.getByText('Página 3 de 3')).toBeInTheDocument()
  })
})

describe('the selects for narrow screens', () => {
  function select(name) {
    return screen.getByRole('combobox', { name })
  }

  it('offer the same choices and show the one in the address', async () => {
    openPage({
      path: `${pagePath}?filtro=sem-consulta&ordem=proxima-consulta`,
    })
    await findList()

    const optionsOf = (name) =>
      within(select(name))
        .getAllByRole('option')
        .map((option) => option.textContent)
    expect(optionsOf('Mostrar')).toEqual([
      'Todos',
      'Com consulta marcada',
      'Sem consulta marcada',
    ])
    expect(optionsOf('Ordenar por')).toEqual(['Nome', 'Próxima consulta'])
    expect(select('Mostrar')).toHaveValue('without_next')
    expect(select('Ordenar por')).toHaveValue('next_appointment')
  })

  it('apply a choice at once, from page 1, keeping the search and the focus', async () => {
    const fetchPatientPage = createFetch(({ page }) =>
      listed([maria], { total: 60, page }),
    )
    const { router } = openPage({ fetchPatientPage })
    await findList()
    await userEvent.type(searchBox(), 'Maria{Enter}')
    await userEvent.click(screen.getByRole('link', { name: 'Seguinte' }))
    await waitFor(() => expect(addressOf(router)).toBe(`${pagePath}?pagina=2`))

    await userEvent.selectOptions(select('Mostrar'), 'Com consulta marcada')
    await waitFor(() =>
      expect(addressOf(router)).toBe(`${pagePath}?filtro=com-consulta`),
    )
    expect(select('Mostrar')).toHaveFocus()

    await userEvent.selectOptions(select('Ordenar por'), 'Próxima consulta')
    await waitFor(() =>
      expect(lastAsked(fetchPatientPage)).toEqual({
        searchText: 'Maria',
        filter: 'with_next',
        sort: 'next_appointment',
        page: 1,
      }),
    )
    expect(addressOf(router)).toBe(
      `${pagePath}?filtro=com-consulta&ordem=proxima-consulta`,
    )
    expect(select('Ordenar por')).toHaveFocus()
    expect(searchBox()).toHaveValue('Maria')
  })
})

describe('signing out', () => {
  it('forgets the search and the patients, even going back', async () => {
    const memory = createPatientListMemory()
    const { router, fetchPatientPage } = openPage({ memory })
    await findList()
    await userEvent.type(searchBox(), 'Maria{Enter}')
    await waitFor(() =>
      expect(lastAsked(fetchPatientPage).searchText).toBe('Maria'),
    )

    await userEvent.click(rows()[0])
    await screen.findByRole('heading', { level: 1, name: 'Paciente maria' })
    await userEvent.click(screen.getAllByRole('button', { name: 'Sair' })[0])
    await screen.findByText('Página de entrada')
    await act(() => router.navigate(-1))

    await findList()
    expect(searchBox()).toHaveValue('')
    expect(lastAsked(fetchPatientPage).searchText).toBe('')
  })
})

describe('failures', () => {
  it('says so and tries again', async () => {
    let isDown = true
    const fetchPatientPage = createFetch(() =>
      isDown ? { outcome: 'failed' } : listed([maria]),
    )
    openPage({ fetchPatientPage })
    expect(
      await screen.findByText(
        'Não foi possível carregar os pacientes.',
        {},
        { timeout: 20000 },
      ),
    ).toBeInTheDocument()

    isDown = false
    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar de novo' }),
    )

    expect(await findList()).toHaveTextContent('Maria Silva')
  })

  it('keeps the page and what was typed when the connection drops', async () => {
    let online = true
    const fetchPatientPage = createFetch(() =>
      online ? listed([maria]) : { outcome: 'failed' },
    )
    const { router, readStaffSession } = openPage({
      fetchPatientPage,
      isOnline: () => online,
    })
    await findList()
    const checksBefore = readStaffSession.mock.calls.length

    online = false
    await userEvent.type(searchBox(), 'Maria Silva{Enter}')
    expect(
      await screen.findByText('Não foi possível carregar os pacientes.'),
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('link', { name: 'Sem consulta marcada' }),
    )

    await waitFor(() =>
      expect(addressOf(router)).toBe(`${pagePath}?filtro=sem-consulta`),
    )
    expect(searchBox()).toHaveValue('Maria Silva')
    expect(readStaffSession).toHaveBeenCalledTimes(checksBefore)
  })
})
