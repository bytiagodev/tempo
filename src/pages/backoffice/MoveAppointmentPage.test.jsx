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
import { createDeskBookingLoader, deskTimesPath } from '@/lib/deskBookingLoader'
import {
  createMoveAppointmentAction,
  moveAppointmentPath,
} from '@/lib/moveAppointmentAction'
import { createMoveAppointmentLoader } from '@/lib/moveAppointmentLoader'
import { AgendaPage } from '@/pages/backoffice/AgendaPage'
import { MoveAppointmentPage } from '@/pages/backoffice/MoveAppointmentPage'

const now = new Date('2026-12-18T10:00:00Z')
const pagePath = '/gestao/agenda/remarcar'
const takenText =
  'Esta hora acabou de ficar ocupada. Escolha outra: o resto continua escolhido.'
const failedText = 'Não foi possível remarcar a consulta. Tente de novo.'

const stored = {
  id: 'own',
  startsAt: '2026-12-21T09:00:00+00:00',
  endsAt: '2026-12-21T09:45:00+00:00',
  durationMinutes: 45,
  status: 'confirmada',
  physiotherapistId: 'joana',
  physiotherapistName: 'Joana Sarmento',
  patientName: 'Maria Soares',
  patientPhone: '910000001',
  serviceName: 'Sessão de fisioterapia',
}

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
  const busyIntervals = [interval('joana', stored.startsAt, stored.endsAt)]

  return {
    takeTime: (startsAt, endsAt) =>
      busyIntervals.push(interval('joana', startsAt, endsAt)),
    fetchRows: vi.fn(async () => ({
      services: [],
      physiotherapists: [joana, duarte],
      openIntervals: [
        interval('joana', '2026-12-21T09:00:00Z', '2026-12-21T11:00:00Z'),
        interval('duarte', '2026-12-21T09:00:00Z', '2026-12-21T10:00:00Z'),
      ],
      busyIntervals: [...busyIntervals],
    })),
  }
}

async function fetchAgendaRows() {
  const moved = appointmentRow(
    'own',
    'joana',
    '2026-12-21T09:15:00Z',
    '2026-12-21T10:00:00Z',
    'confirmada',
    'Maria Soares',
  )

  return {
    physiotherapistRows: [joana, duarte],
    workingHourRows: hoursRows('joana'),
    appointmentRows: [moved],
    timeOffRows: [],
  }
}

function movedReport({ appointmentId, appointmentStart }) {
  return {
    outcome: 'moved',
    appointmentId,
    physiotherapistId: 'joana',
    appointmentStart,
  }
}

async function openPage({
  appointment = stored,
  clinic = createClinic(),
  move = async (request) => movedReport(request),
  fetchAppointment = async () => appointment,
} = {}) {
  const moveAppointment = vi.fn(move)
  const router = createMemoryRouter(
    [
      {
        path: '/gestao/agenda',
        Component: AgendaPage,
        loader: createAgendaLoader(fetchAgendaRows),
      },
      {
        path: pagePath,
        Component: MoveAppointmentPage,
        loader: createMoveAppointmentLoader(fetchAppointment, clinic.fetchRows),
        shouldRevalidate: () => false,
      },
      {
        path: moveAppointmentPath,
        action: createMoveAppointmentAction(moveAppointment),
      },
      {
        path: deskTimesPath,
        loader: createDeskBookingLoader(clinic.fetchRows),
        shouldRevalidate: () => false,
      },
    ],
    { initialEntries: [`${pagePath}?consulta=own&dia=2026-12-21`] },
  )
  await act(async () => {
    render(<RouterProvider router={router} />)
  })

  return { router, clinic, moveAppointment }
}

const button = (name) => screen.getByRole('button', { name })
const press = (name) => userEvent.click(button(name))
const pick = (name) => userEvent.click(screen.getByRole('radio', { name }))
const listTimes = () =>
  screen
    .queryAllByRole('radio', { name: /^\d\d:\d\d$/ })
    .map((time) => time.closest('label').textContent)
const address = (router) =>
  router.state.location.pathname + router.state.location.search

describe('choosing the new time', () => {
  it('starts on the day and physiotherapist of the appointment, without its own time', async () => {
    await openPage()

    expect(screen.getByLabelText('Dia')).toHaveValue('2026-12-21')
    expect(screen.getByRole('radio', { name: 'Joana Sarmento' })).toBeChecked()
    expect(listTimes()).toEqual(['09:15', '09:30', '09:45', '10:00', '10:15'])
  })

  it('shows from, to and the phone to call before anything is sent', async () => {
    const { moveAppointment } = await openPage()

    const change = () => screen.getByLabelText('Mudança')
    expect(change()).toHaveTextContent('09:00–09:45')
    expect(change()).toHaveTextContent('Por escolher')

    await pick('10:00')

    expect(change()).toHaveTextContent('10:00–10:45')
    expect(
      screen.getByText(/A Tempo não avisa o paciente da mudança\./),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '910 000 001' })).toHaveAttribute(
      'href',
      'tel:+351910000001',
    )
    expect(moveAppointment).not.toHaveBeenCalled()
  })

  it('asks for a time and puts the focus on the first one', async () => {
    const { moveAppointment } = await openPage()

    await press('Remarcar consulta')

    expect(screen.getByText('Escolha a hora.')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '09:15' })).toHaveFocus()
    expect(moveAppointment).not.toHaveBeenCalled()
  })
})

describe('moving', () => {
  it('sends what was on screen once and opens the appointment on its day', async () => {
    const { router, moveAppointment } = await openPage()
    await pick('09:15')

    await act(async () => {
      button('Remarcar consulta').click()
      button('Remarcar consulta').click()
    })

    const dialog = await screen.findByRole('dialog', { name: 'Maria Soares' })
    expect(within(dialog).getByText('Consulta remarcada.')).toHaveAttribute(
      'role',
      'status',
    )
    expect(address(router)).toBe('/gestao/agenda?dia=2026-12-21&consulta=own')
    expect(moveAppointment).toHaveBeenCalledOnce()
    expect(moveAppointment).toHaveBeenCalledWith({
      appointmentId: 'own',
      expectedStart: stored.startsAt,
      expectedPhysiotherapistId: 'joana',
      appointmentStart: '2026-12-21T09:15:00.000Z',
      physiotherapistId: 'joana',
    })
  })

  it('says a time was taken, keeps the choices and shows fresh times', async () => {
    const clinic = createClinic()
    await openPage({
      clinic,
      move: async () => {
        clinic.takeTime('2026-12-21T10:00:00Z', '2026-12-21T11:00:00Z')
        return { outcome: 'slot_unavailable' }
      },
    })
    await pick('10:00')

    await press('Remarcar consulta')

    expect(await screen.findByText(takenText)).toBeInTheDocument()
    await waitFor(() => expect(listTimes()).toEqual(['09:15']))
    expect(screen.getByRole('radio', { name: 'Joana Sarmento' })).toBeChecked()
    expect(screen.getByLabelText('Dia')).toHaveValue('2026-12-21')
  })

  it('shows how the appointment is now when someone else moved it', async () => {
    await openPage({
      move: async () => ({
        outcome: 'appointment_changed',
        appointment: {
          ...stored,
          startsAt: '2026-12-22T10:00:00+00:00',
          endsAt: '2026-12-22T10:45:00+00:00',
        },
      }),
    })
    await pick('09:15')

    await press('Remarcar consulta')

    expect(
      await screen.findByText(/Esta consulta foi alterada entretanto\./),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Mudança')).toHaveTextContent(
      'terça-feira, 22 de dezembro',
    )
  })

  it('shows it cancelled, without a form, when someone else cancelled it', async () => {
    await openPage({
      move: async () => ({
        outcome: 'status_changed',
        appointment: { ...stored, status: 'cancelada' },
      }),
    })
    await pick('09:15')

    await press('Remarcar consulta')

    expect(
      await screen.findByText(
        'O estado desta consulta foi alterado entretanto.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Cancelada')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Remarcar consulta' }),
    ).toBeNull()
    expect(
      screen.getByRole('link', { name: 'Ver a consulta' }),
    ).toHaveAttribute('href', '/gestao/agenda?dia=2026-12-21&consulta=own')
  })

  it('never looks like a move when it fails, and can be tried again', async () => {
    const move = vi
      .fn()
      .mockResolvedValueOnce({ outcome: 'failed' })
      .mockImplementation(async (request) => movedReport(request))
    const { router } = await openPage({ move })
    await pick('09:15')

    await press('Remarcar consulta')

    expect(await screen.findByText(failedText)).toBeInTheDocument()
    expect(address(router)).toMatch('/remarcar')
    expect(screen.getByRole('radio', { name: '09:15' })).toBeChecked()

    await press('Remarcar consulta')
    expect(
      await screen.findByRole('dialog', { name: 'Maria Soares' }),
    ).toBeInTheDocument()
  })
})

describe('an appointment that cannot be moved', () => {
  it.each([
    [
      { ...stored, startsAt: '2026-12-18T09:00:00+00:00' },
      'Esta consulta já começou e não pode ser remarcada.',
    ],
    [{ ...stored, status: 'cancelada' }, 'Esta consulta foi cancelada.'],
  ])('says why and offers no form', async (appointment, text) => {
    await openPage({ appointment })

    expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('says when it does not exist', async () => {
    await openPage({ appointment: null })

    expect(screen.getByText('Esta consulta já não existe.')).toBeInTheDocument()
  })

  it('says when loading failed', async () => {
    await openPage({
      fetchAppointment: async () => {
        throw new Error('down')
      },
    })

    expect(
      screen.getByText('Não foi possível carregar a consulta.'),
    ).toBeInTheDocument()
    expect(button('Tentar de novo')).toBeInTheDocument()
  })
})
