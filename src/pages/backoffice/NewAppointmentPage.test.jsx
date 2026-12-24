import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAgendaLoader } from '@/lib/agendaLoader'
import {
  appointmentRow,
  duarte,
  hoursRows,
  joana,
} from '@/lib/agendaRows.fixture'
import {
  createDeskBookingAction,
  createPatientSearchAction,
  deskBookingPath,
  patientSearchPath,
} from '@/lib/deskBookingAction'
import { createDeskBookingLoader, deskTimesPath } from '@/lib/deskBookingLoader'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'
import { AgendaPage } from '@/pages/backoffice/AgendaPage'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'
import { NewAppointmentPage } from '@/pages/backoffice/NewAppointmentPage'

const now = new Date('2026-12-18T10:00:00Z')
const pagePath = '/gestao/agenda/nova'
const maria = { id: 'maria', full_name: 'Maria Soares', phone: '910000001' }
const rui = { id: 'rui', full_name: 'Rui Matos', phone: '910000002' }
const failedText =
  'Não foi possível confirmar a marcação. Tente de novo: se já ficou guardada, não fica repetida.'
const takenText =
  'Esta hora acabou de ficar ocupada. Escolha outra: o resto continua preenchido.'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function interval(physiotherapistId, startsAt, endsAt) {
  return {
    physiotherapist_id: physiotherapistId,
    starts_at: startsAt,
    ends_at: endsAt,
  }
}

function createClinic() {
  const busyIntervals = []

  return {
    takeTime: (startsAt, endsAt) =>
      busyIntervals.push(interval('joana', startsAt, endsAt)),
    fetchRows: vi.fn(async () => ({
      services: [
        { id: 'avaliacao', name: 'Avaliação inicial', duration_minutes: 60 },
        {
          id: 'sessao',
          name: 'Sessão de fisioterapia',
          duration_minutes: 45,
        },
      ],
      physiotherapists: [joana, duarte],
      openIntervals: [
        interval('joana', '2026-12-18T15:00:00Z', '2026-12-18T16:30:00Z'),
        interval('duarte', '2026-12-21T09:00:00Z', '2026-12-21T10:00:00Z'),
      ],
      busyIntervals: [...busyIntervals],
    })),
  }
}

function bookedReport({ appointmentStart }) {
  return {
    outcome: 'booked',
    appointmentId: 'nova',
    physiotherapistId: 'joana',
    appointmentStart,
  }
}

async function fetchAgendaRows() {
  const booked = appointmentRow(
    'nova',
    'joana',
    '2026-12-18T15:15:00Z',
    '2026-12-18T16:00:00Z',
    'confirmada',
    'Maria Soares',
  )

  return {
    physiotherapistRows: [joana, duarte],
    workingHourRows: hoursRows('joana'),
    appointmentRows: [{ ...booked, source: 'rececao' }],
    timeOffRows: [],
  }
}

function resourceRoutes({ clinic, findPatients, bookFromDesk }) {
  return [
    {
      path: patientSearchPath,
      action: createPatientSearchAction(findPatients),
    },
    {
      path: deskBookingPath,
      action: createDeskBookingAction(bookFromDesk),
    },
    {
      path: deskTimesPath,
      loader: createDeskBookingLoader(clinic.fetchRows),
      shouldRevalidate: () => false,
    },
  ]
}

async function openPage({
  query = '?dia=2026-12-18',
  clinic = createClinic(),
  findPatients = async () => ({
    outcome: 'patients_found',
    patients: [maria, rui],
  }),
  book = async (request) => bookedReport(request),
} = {}) {
  const bookFromDesk = vi.fn(book)
  const searchPatients = vi.fn(findPatients)
  const router = createMemoryRouter(
    [
      {
        path: '/gestao/agenda',
        Component: AgendaPage,
        loader: createAgendaLoader(fetchAgendaRows),
      },
      {
        path: pagePath,
        Component: NewAppointmentPage,
        loader: createDeskBookingLoader(clinic.fetchRows),
        shouldRevalidate: () => false,
      },
      ...resourceRoutes({ clinic, findPatients: searchPatients, bookFromDesk }),
    ],
    { initialEntries: [`${pagePath}${query}`] },
  )
  await act(async () => {
    render(<RouterProvider router={router} />)
  })

  return { router, clinic, bookFromDesk, searchPatients }
}

const button = (name) => screen.getByRole('button', { name })
const press = (name) => userEvent.click(button(name))
const pick = (name) => userEvent.click(screen.getByRole('radio', { name }))
const searchBox = () =>
  screen.getByRole('searchbox', { name: 'Procurar por nome ou telemóvel' })
const listTimes = () =>
  screen
    .queryAllByRole('radio', { name: /^\d\d:\d\d$/ })
    .map((time) => time.closest('label').textContent)

async function pickMaria() {
  await userEvent.type(searchBox(), 'Maria')
  await userEvent.click(await screen.findByRole('button', { name: /Maria/ }))
}

async function pickSessionAt(time) {
  await pick(/Sessão de fisioterapia/)
  await pick(time)
}

describe('choosing', () => {
  it('starts on the day and the physiotherapist of the address, with the demo notice', async () => {
    await openPage({ query: '?dia=2026-12-21&fisioterapeuta=duarte' })

    expect(screen.getByLabelText('Dia')).toHaveValue('2026-12-21')
    expect(screen.getByRole('radio', { name: 'Duarte Meireles' })).toBeChecked()
    expect(
      screen.getByText('Demonstração: use apenas dados inventados.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Escolha o serviço para ver as horas livres.'),
    ).toBeInTheDocument()
  })

  it('offers each quarter hour the whole service fits in', async () => {
    await openPage()

    await pick(/Avaliação inicial/)
    expect(listTimes()).toEqual(['15:00', '15:15', '15:30'])

    await pick(/Sessão de fisioterapia/)
    expect(listTimes()).toEqual(['15:00', '15:15', '15:30', '15:45'])
  })

  it('says a day has no free time and leads to the next one with some', async () => {
    await openPage({ query: '?dia=2026-12-19' })
    await pick(/Sessão de fisioterapia/)

    expect(screen.getByText('Sem horas livres neste dia.')).toBeInTheDocument()
    await press('Ver segunda-feira, 21 de dezembro')

    expect(screen.getByLabelText('Dia')).toHaveValue('2026-12-21')
    await waitFor(() => expect(listTimes()).toEqual(['09:00', '09:15']))
  })

  it('shows a summary of what was chosen', async () => {
    await openPage()
    await pickMaria()
    await pickSessionAt('15:15')

    const summary = within(
      screen.getByRole('heading', { name: 'Resumo' }).parentElement,
    )
    expect(summary.getByText('Maria Soares')).toBeInTheDocument()
    expect(summary.getByText('Sessão de fisioterapia')).toBeInTheDocument()
    expect(summary.getByText('Sem preferência')).toBeInTheDocument()
    expect(summary.getByText(/15:15–16:00/)).toBeInTheDocument()
  })

  it('says what is missing and goes to the first of it', async () => {
    const { bookFromDesk } = await openPage()

    await press('Marcar consulta')

    expect(
      screen.getByText('Escolha um paciente ou crie um novo.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Escolha o serviço.')).toBeInTheDocument()
    expect(screen.getByText('Escolha a hora.')).toBeInTheDocument()
    expect(searchBox()).toHaveFocus()
    expect(bookFromDesk).not.toHaveBeenCalled()
  })
})

describe('the patient', () => {
  it('is searched for only after three characters', async () => {
    const { searchPatients } = await openPage()

    await userEvent.type(searchBox(), 'Ma')
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(searchPatients).not.toHaveBeenCalled()

    await userEvent.type(searchBox(), 'r')
    expect(
      await screen.findByText('2 pacientes encontrados.'),
    ).toBeInTheDocument()
    expect(searchPatients).toHaveBeenCalledWith('Mar')
  })

  it('tells nobody found from a failed search', async () => {
    let patients = null
    await openPage({
      findPatients: async () =>
        patients
          ? { outcome: 'patients_found', patients }
          : { outcome: 'failed' },
    })

    await userEvent.type(searchBox(), 'Zulmira')
    expect(
      await screen.findByText('Não foi possível procurar.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Nenhum paciente encontrado.')).toBeNull()

    patients = []
    await press('Tentar de novo')
    expect(
      await screen.findByText('Nenhum paciente encontrado.'),
    ).toBeInTheDocument()
  })

  it('is created from what was typed, with its own errors', async () => {
    const { bookFromDesk } = await openPage()
    await userEvent.type(searchBox(), 'Ana Lima')
    await press('Criar paciente')

    expect(screen.getByLabelText('Nome')).toHaveValue('Ana Lima')
    await pickSessionAt('15:15')
    await press('Marcar consulta')
    expect(await screen.findByText('Escreva o telemóvel.')).toBeInTheDocument()
    expect(screen.getByLabelText('Telemóvel')).toHaveFocus()
    expect(bookFromDesk).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Telemóvel'), '910 000 003')
    await press('Marcar consulta')
    await waitFor(() => expect(bookFromDesk).toHaveBeenCalledOnce())
    expect(bookFromDesk.mock.calls[0][0].patient).toMatchObject({
      fullName: 'Ana Lima',
      phone: '910000003',
    })
  })

  it('that already exists is offered and used', async () => {
    const { bookFromDesk } = await openPage({
      book: async (request) =>
        request.patient.id
          ? bookedReport(request)
          : { outcome: 'patient_exists', patient: maria },
    })
    await userEvent.type(searchBox(), 'Maria Soares')
    await press('Criar paciente')
    await userEvent.type(screen.getByLabelText('Telemóvel'), '910000001')
    await pickSessionAt('15:15')
    await press('Marcar consulta')

    expect(
      await screen.findByText(
        'Já existe um paciente com este nome e telemóvel:',
      ),
    ).toBeInTheDocument()
    await press('Usar este paciente')
    expect(button('Marcar consulta')).toHaveFocus()
    await press('Marcar consulta')

    await screen.findByText('Consulta marcada.')
    expect(bookFromDesk.mock.calls[1][0].patient).toEqual({ id: 'maria' })
  })
})

describe('booking', () => {
  it('lands on the day with the new appointment open and its reference', async () => {
    const { router, bookFromDesk } = await openPage()
    await pickMaria()
    await pickSessionAt('15:15')
    await press('Marcar consulta')

    const panel = within(
      await screen.findByRole('dialog', { name: 'Maria Soares' }),
    )
    expect(panel.getByText('Consulta marcada.')).toBeInTheDocument()
    expect(panel.getByText('TP-4K7Q')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/gestao/agenda')
    expect(router.state.location.search).toBe('?dia=2026-12-18&consulta=nova')
    expect(bookFromDesk).toHaveBeenCalledWith({
      serviceId: 'sessao',
      physiotherapistId: 'qualquer',
      appointmentStart: '2026-12-18T15:15:00.000Z',
      patient: { id: 'maria' },
    })
  })

  it('never puts a name or a phone in the address', async () => {
    const { router } = await openPage()
    const addresses = []
    router.subscribe(({ location, fetchers }) => {
      addresses.push(location.pathname + location.search + location.hash)
      fetchers.forEach(({ formAction }) => addresses.push(formAction ?? ''))
    })
    await pickMaria()
    await pickSessionAt('15:15')
    await press('Marcar consulta')
    await screen.findByText('Consulta marcada.')

    expect(addresses.join(' ')).not.toMatch(/Maria|Soares|910000001/i)
  })

  it('is asked for once however often the button is pressed', async () => {
    let answer
    const { bookFromDesk } = await openPage({
      book: () => new Promise((resolve) => (answer = resolve)),
    })
    await pickMaria()
    await pickSessionAt('15:15')
    await userEvent.dblClick(button('Marcar consulta'))
    await userEvent.click(button(/marcar/i))

    expect(bookFromDesk).toHaveBeenCalledOnce()
    await act(async () => answer({ outcome: 'failed' }))
    expect(await screen.findByText(failedText)).toBeInTheDocument()
  })

  it('a time taken meanwhile keeps everything and shows the times that are left', async () => {
    const clinic = createClinic()
    const { bookFromDesk } = await openPage({
      clinic,
      book: async (request) => {
        if (request.appointmentStart !== '2026-12-18T15:00:00.000Z') {
          return bookedReport(request)
        }
        clinic.takeTime('2026-12-18T15:00:00Z', '2026-12-18T15:45:00Z')
        return { outcome: 'slot_unavailable' }
      },
    })
    await pickMaria()
    await pickSessionAt('15:00')
    await press('Marcar consulta')

    expect(await screen.findByText(takenText)).toBeInTheDocument()
    await waitFor(() => expect(listTimes()).toEqual(['15:45']))
    expect(screen.queryByText('Consulta marcada.')).toBeNull()
    expect(button('Mudar')).toBeInTheDocument()
    expect(
      screen.getByRole('radio', { name: /Sessão de fisioterapia/ }),
    ).toBeChecked()

    await pick('15:45')
    expect(screen.queryByText(takenText)).toBeNull()
    await press('Marcar consulta')
    await screen.findByText('Consulta marcada.')
    expect(bookFromDesk).toHaveBeenCalledTimes(2)
  })

  it('a failure keeps what was typed, never looks like success and can be tried again', async () => {
    let isOnline = false
    const { router, bookFromDesk } = await openPage({
      book: async (request) =>
        isOnline ? bookedReport(request) : { outcome: 'failed' },
    })
    await press('Criar paciente')
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana Lima')
    await userEvent.type(screen.getByLabelText('Telemóvel'), '910000003')
    await pickSessionAt('15:15')
    await press('Marcar consulta')

    expect(await screen.findByText(failedText)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(pagePath)
    expect(screen.getByLabelText('Nome')).toHaveValue('Ana Lima')
    expect(screen.getByLabelText('Telemóvel')).toHaveValue('910000003')
    expect(screen.getByRole('radio', { name: '15:15' })).toBeChecked()

    isOnline = true
    await press('Marcar consulta')
    await screen.findByText('Consulta marcada.')
    expect(bookFromDesk).toHaveBeenCalledTimes(2)
  })
})

describe('a refusal of a form sent with Enter', () => {
  it('is brought into view', async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    await openPage({ book: async () => ({ outcome: 'failed' }) })
    await pickSessionAt('15:15')
    await press('Criar paciente')
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana Lima')
    await userEvent.type(screen.getByLabelText('Telemóvel'), '910000003{Enter}')

    await screen.findByText(failedText)
    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' })
    expect(scrollIntoView.mock.contexts[0]).toHaveTextContent(failedText)
  })
})

describe('when the times cannot be loaded', () => {
  it('says so instead of showing an empty day', async () => {
    const clinic = createClinic()
    clinic.fetchRows.mockRejectedValue(new Error('network'))
    await openPage({ clinic })

    expect(
      screen.getByText('Não foi possível carregar a marcação.'),
    ).toBeInTheDocument()
  })

  it('keeps the patient and tries another day again', async () => {
    const clinic = createClinic()
    await openPage({ clinic })
    await pickMaria()
    await pick(/Sessão de fisioterapia/)

    clinic.fetchRows.mockRejectedValueOnce(new Error('network'))
    await press('Dia seguinte')
    expect(
      await screen.findByText('Não foi possível carregar as horas livres.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Sem horas livres neste dia.')).toBeNull()

    await press('Tentar de novo')
    expect(
      await screen.findByText('Sem horas livres neste dia.'),
    ).toBeInTheDocument()
    expect(button('Mudar')).toBeInTheDocument()
  })
})

describe('behind the access check', () => {
  it('a lost connection keeps the page and what was typed', async () => {
    let isOnline = true
    const clinic = createClinic()
    const readStaffSession = vi.fn(async () => {
      if (!isOnline) throw new Error('network')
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
          createDeskBookingLoader(clinic.fetchRows),
        ),
        ...resourceRoutes({
          clinic,
          findPatients: async () => ({ outcome: 'failed' }),
          bookFromDesk: async () => ({ outcome: 'failed' }),
        }),
      ],
      {
        dataStrategy: loadNeededRoutes,
        initialEntries: [`${pagePath}?dia=2026-12-18`],
      },
    )
    render(<RouterProvider router={router} />)
    await screen.findByRole('searchbox', {}, { timeout: 20000 })
    const checksBefore = readStaffSession.mock.calls.length

    isOnline = false
    await userEvent.type(searchBox(), 'Ana Lima')
    expect(
      await screen.findByText('Não foi possível procurar.'),
    ).toBeInTheDocument()
    await press('Criar paciente')
    await userEvent.type(screen.getByLabelText('Telemóvel'), '910000003')
    await pickSessionAt('15:15')
    await press('Marcar consulta')

    expect(await screen.findByText(failedText)).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveValue('Ana Lima')
    expect(readStaffSession).toHaveBeenCalledTimes(checksBefore)
  }, 30000)
})
