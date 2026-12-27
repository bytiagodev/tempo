import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'
import { openedFromListState } from '@/lib/patientRecord'
import { createPatientRecordLoader } from '@/lib/patientRecordLoader'
import { createSignOutAction, signOutPath } from '@/lib/signOutAction'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'

const id = '0b6f0c9e-1d2a-4b3c-8d4e-5f6a7b8c9d0e'
const recordPath = `/gestao/pacientes/${id}`
const patient = {
  fullName: 'Maria Silva',
  phone: '912345678',
  email: 'maria@example.com',
  nif: '123456789',
  internalNote: 'Prefere vir de manhã.',
}

beforeAll(async () => {
  await Promise.all([
    import('@/pages/backoffice/BackofficeLayout'),
    import('@/pages/backoffice/BackofficeAccessError'),
    import('@/pages/backoffice/PatientPage'),
    import('@/pages/backoffice/PatientListPage'),
    import('@/pages/backoffice/AgendaPage'),
  ])
}, 30000)

function appointment(appointmentId, day, status = 'confirmada') {
  return {
    id: appointmentId,
    startsAt: `${day}T10:00:00Z`,
    endsAt: `${day}T10:45:00Z`,
    status,
    serviceName: 'Sessão de fisioterapia',
    physiotherapistName: 'Joana Sarmento',
  }
}

const history = [
  appointment('missed', '2020-03-10', 'faltou'),
  appointment('unrecorded', '2020-04-14'),
  appointment('done', '2020-02-11', 'concluida'),
  appointment('cancelled-past', '2020-01-14', 'cancelada'),
  appointment('far', '2099-06-09'),
  appointment('soon', '2099-05-12', 'cancelada'),
]

function manyPast(count) {
  return Array.from({ length: count }, (unused, place) =>
    appointment(
      `past-${place}`,
      new Date(Date.UTC(2020, 0, 1 + place)).toISOString().slice(0, 10),
      'concluida',
    ),
  )
}

const recordWith = (changes = {}) => ({
  patient,
  appointments: history,
  ...changes,
})

function openPage({
  fetchRecord = vi.fn(async () => recordWith()),
  path = recordPath,
  state,
  entriesBefore = [],
} = {}) {
  let signedIn = true
  const readStaffSession = vi.fn(async () =>
    signedIn
      ? {
          status: 'staff',
          staff: { id: '1', fullName: 'Rita', role: 'rececao' },
        }
      : { status: 'signed_out' },
  )
  const router = createMemoryRouter(
    [
      createBackofficeRoutes(
        readStaffSession,
        () => null,
        () => ({
          agenda: null,
          week: null,
          view: 'dia',
          lisbonDay: '2099-06-09',
          today: '2030-01-01',
        }),
        undefined,
        undefined,
        undefined,
        createPatientRecordLoader(fetchRecord),
      ),
      {
        path: signOutPath,
        action: createSignOutAction(
          async () => {
            signedIn = false
            return 'signed_out'
          },
          () => {},
        ),
      },
      { path: '/gestao/entrar', Component: () => <p>Página de entrada</p> },
    ],
    {
      dataStrategy: loadNeededRoutes,
      initialEntries: [...entriesBefore, { pathname: path, state }],
      initialIndex: entriesBefore.length,
    },
  )
  render(<RouterProvider router={router} />)

  return { router, fetchRecord, readStaffSession }
}

function findHeading(name) {
  return screen.findByRole('heading', { level: 1, name }, { timeout: 20000 })
}

function group(name) {
  return within(screen.getByRole('region', { name }))
}

function rowsOf(name) {
  return group(name).getAllByRole('link')
}

const addressOf = (router) =>
  router.state.location.pathname + router.state.location.search

describe('the record', () => {
  it('heads the page with the name and links the mobile and the email', async () => {
    openPage()
    await findHeading('Maria Silva')

    const contacts = group('Contactos')
    expect(contacts.getByRole('link', { name: '912 345 678' })).toHaveAttribute(
      'href',
      'tel:+351912345678',
    )
    expect(
      contacts.getByRole('link', { name: 'maria@example.com' }),
    ).toHaveAttribute('href', 'mailto:maria@example.com')
    expect(contacts.getByText('123456789')).toBeInTheDocument()
    expect(
      group('Nota interna').getByText('Prefere vir de manhã.'),
    ).toBeInTheDocument()
  })

  it('keeps the name out of the page title', async () => {
    openPage()
    await findHeading('Maria Silva')

    await waitFor(() =>
      expect(document.title).toBe('Paciente | Tempo Fisioterapia'),
    )
  })

  it('says what is missing', async () => {
    openPage({
      fetchRecord: async () => ({
        patient: { ...patient, email: null, nif: null, internalNote: '  ' },
        appointments: [],
      }),
    })
    await findHeading('Maria Silva')

    expect(group('Contactos').getByText('Sem email')).toBeInTheDocument()
    expect(group('Contactos').getByText('Sem NIF')).toBeInTheDocument()
    expect(screen.getByText('Sem nota interna.')).toBeInTheDocument()
    expect(screen.getByText('Sem próximas consultas.')).toBeInTheDocument()
    expect(screen.getByText('Sem consultas anteriores.')).toBeInTheDocument()
  })

  it('has one heading for the name and one for each part, in order', async () => {
    openPage()
    await findHeading('Maria Silva')

    expect(
      within(screen.getByRole('main'))
        .getAllByRole('heading')
        .map((heading) => `${heading.tagName} ${heading.textContent}`),
    ).toEqual([
      'H1 Maria Silva',
      'H2 Contactos',
      'H2 Nota interna',
      'H2 Próximas consultas',
      'H2 Consultas anteriores',
    ])
  })

  it('changes nothing in place and links to the form that does', async () => {
    openPage()
    await findHeading('Maria Silva')

    const main = within(screen.getByRole('main'))
    expect(main.queryByRole('button')).not.toBeInTheDocument()
    expect(main.queryByRole('textbox')).not.toBeInTheDocument()
    expect(main.getByRole('link', { name: 'Editar' })).toHaveAttribute(
      'href',
      `${recordPath}/editar`,
    )
  })
})

describe('the appointments', () => {
  it('lists the next ones soonest first and the past ones newest first', async () => {
    openPage()
    await findHeading('Maria Silva')

    const [soon, far] = rowsOf('Próximas consultas')
    expect(soon).toHaveTextContent('12 de maio de 2099')
    expect(soon).toHaveTextContent('11:00–11:45')
    expect(soon).toHaveTextContent('Sessão de fisioterapia')
    expect(soon).toHaveTextContent('Joana Sarmento')
    expect(soon).toHaveTextContent('Cancelada')
    expect(far).toHaveTextContent('9 de junho de 2099')
    expect(far).toHaveTextContent('Confirmada')

    const past = rowsOf('Consultas anteriores').map((row) => row.textContent)
    expect(past).toEqual([
      expect.stringMatching(/14 de abril de 2020.*Por registar/),
      expect.stringMatching(/10 de março de 2020.*Faltou/),
      expect.stringMatching(/11 de fevereiro de 2020.*Concluída/),
      expect.stringMatching(/14 de janeiro de 2020.*Cancelada/),
    ])
  })

  it('opens each one in the agenda, and back returns to the record', async () => {
    const { router, fetchRecord } = openPage()
    await findHeading('Maria Silva')

    const [first] = rowsOf('Próximas consultas')
    expect(first).toHaveAttribute(
      'href',
      '/gestao/agenda?dia=2099-05-12&consulta=soon',
    )
    await userEvent.click(first)
    await findHeading('Agenda')

    await act(() => router.navigate(-1))

    await findHeading('Maria Silva')
    expect(fetchRecord).toHaveBeenCalledTimes(2)
  })

  it('reads the record again when the window is seen again', async () => {
    const fetchRecord = vi.fn(async () => recordWith())
    openPage({ fetchRecord })
    await findHeading('Maria Silva')
    fetchRecord.mockResolvedValue(
      recordWith({ patient: { ...patient, fullName: 'Maria Silva Costa' } }),
    )

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    await findHeading('Maria Silva Costa')
  })
})

describe('a long history', () => {
  const longRecord = async () => recordWith({ appointments: manyPast(57) })

  it('says how many there are and shows the newest ten', async () => {
    openPage({ fetchRecord: longRecord })
    await findHeading('Maria Silva')

    expect(
      screen.getByText('A mostrar 10 de 57 consultas.'),
    ).toBeInTheDocument()
    expect(rowsOf('Consultas anteriores')).toHaveLength(10)
  })

  it('shows all of them on request, from where the list stopped, without reading again', async () => {
    const fetchRecord = vi.fn(longRecord)
    const { router, readStaffSession } = openPage({ fetchRecord })
    await findHeading('Maria Silva')

    await userEvent.click(
      screen.getByRole('button', { name: 'Mostrar as 57 consultas' }),
    )

    await waitFor(() => expect(rowsOf('Consultas anteriores')).toHaveLength(57))
    expect(rowsOf('Consultas anteriores')[10]).toHaveFocus()
    expect(screen.getByText('57 consultas')).toBeInTheDocument()
    expect(addressOf(router)).toBe(`${recordPath}?anteriores=todas`)
    expect(fetchRecord).toHaveBeenCalledTimes(1)
    expect(readStaffSession).toHaveBeenCalledTimes(1)
  })

  it('is still whole after opening one and coming back', async () => {
    const { router } = openPage({ fetchRecord: longRecord })
    await findHeading('Maria Silva')
    await userEvent.click(
      screen.getByRole('button', { name: 'Mostrar as 57 consultas' }),
    )
    await waitFor(() => expect(rowsOf('Consultas anteriores')).toHaveLength(57))

    await userEvent.click(rowsOf('Consultas anteriores')[40])
    await findHeading('Agenda')
    await act(() => router.navigate(-1))

    await findHeading('Maria Silva')
    expect(rowsOf('Consultas anteriores')).toHaveLength(57)
  })
})

describe('the way back to the list', () => {
  const backLink = () =>
    screen.getByRole('link', { name: 'Voltar aos pacientes' })

  it('goes back to the list as it was when the record was opened from it', async () => {
    const listEntry = '/gestao/pacientes?filtro=com-consulta&pagina=2'
    const { router } = openPage({
      state: openedFromListState,
      entriesBefore: [listEntry],
    })
    await findHeading('Maria Silva')

    await userEvent.click(backLink())

    await waitFor(() => expect(addressOf(router)).toBe(listEntry))
    expect(router.state.historyAction).toBe('POP')
  })

  it('still goes back to it after the whole history was asked for', async () => {
    const listEntry = '/gestao/pacientes?pagina=2'
    const { router } = openPage({
      fetchRecord: async () => recordWith({ appointments: manyPast(12) }),
      state: openedFromListState,
      entriesBefore: [listEntry],
    })
    await findHeading('Maria Silva')
    await userEvent.click(
      screen.getByRole('button', { name: 'Mostrar as 12 consultas' }),
    )

    await userEvent.click(backLink())

    await waitFor(() => expect(addressOf(router)).toBe(listEntry))
  })

  it('opens the list when the record was opened by its address', async () => {
    const { router } = openPage()
    await findHeading('Maria Silva')

    await userEvent.click(backLink())

    await waitFor(() => expect(addressOf(router)).toBe('/gestao/pacientes'))
  })
})

describe('when there is no record to show', () => {
  it.each([
    ['an id that is not a UUID', '/gestao/pacientes/abc'],
    ['an id that matches nobody', recordPath],
  ])('says so for %s, with a link to the list', async (unused, path) => {
    openPage({ path, fetchRecord: async () => null })
    await findHeading('Paciente não encontrado')

    expect(
      screen.getByText('Este paciente não existe ou o endereço está errado.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Voltar aos pacientes' }),
    ).toHaveAttribute('href', '/gestao/pacientes')
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
    expect(screen.getByRole('navigation', { name: 'Gestão' })).toBeVisible()
  })

  it('offers to try again after a failed connection, and then shows the record', async () => {
    const fetchRecord = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue(recordWith())
    openPage({ fetchRecord })
    await findHeading('Paciente')

    expect(
      screen
        .getByText('Não foi possível carregar o paciente.')
        .closest('div[role="alert"]'),
    ).not.toBeNull()
    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar de novo' }),
    )

    await findHeading('Maria Silva')
  })
})

describe('signing out', () => {
  it('leaves nothing of the record on screen, also after going back', async () => {
    const { router } = openPage({ entriesBefore: ['/gestao/pacientes'] })
    await findHeading('Maria Silva')

    await userEvent.click(screen.getAllByRole('button', { name: 'Sair' })[0])
    await screen.findByText('Página de entrada')
    expect(screen.queryByText('Maria Silva')).not.toBeInTheDocument()

    await act(() => router.navigate(-1))

    await screen.findByText('Página de entrada')
    expect(screen.queryByText('Maria Silva')).not.toBeInTheDocument()
  })
})
