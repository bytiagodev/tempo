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
  timeOffRow,
} from '@/lib/agendaRows.fixture'
import { AgendaPage } from '@/pages/backoffice/AgendaPage'

const now = new Date('2026-12-18T10:00:00Z')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
})

afterEach(() => {
  vi.useRealTimers()
})

const bothPeople = {
  physiotherapistRows: [joana, duarte],
  workingHourRows: [...hoursRows('joana'), ...hoursRows('duarte')],
  appointmentRows: [],
  timeOffRows: [],
}

const busyDay = {
  ...bothPeople,
  appointmentRows: [
    appointmentRow(
      'a',
      'joana',
      '2026-12-18T09:00:00Z',
      '2026-12-18T09:45:00Z',
      'confirmada',
      'Maria',
    ),
    appointmentRow(
      'b',
      'duarte',
      '2026-12-18T09:00:00Z',
      '2026-12-18T10:00:00Z',
      'cancelada',
      'Rui',
    ),
    appointmentRow(
      'c',
      'duarte',
      '2026-12-18T15:00:00Z',
      '2026-12-18T15:45:00Z',
      'confirmada',
      'Ana',
    ),
  ],
}

async function openAgenda(rows = busyDay, address = '/gestao/agenda') {
  const fetchRows = vi.fn(async () => rows)
  const router = createMemoryRouter(
    [
      {
        path: '/gestao/agenda',
        Component: AgendaPage,
        loader: createAgendaLoader(fetchRows),
      },
    ],
    { initialEntries: [address] },
  )
  await act(async () => {
    render(<RouterProvider router={router} />)
  })
  await screen.findByRole('heading', { level: 1, name: 'Agenda' })

  return { router, fetchRows }
}

function appointmentTexts() {
  return [...document.querySelectorAll('li[data-kind="appointment"]')].map(
    (item) => item.textContent,
  )
}

async function shownDay(lisbonDay) {
  await waitFor(() =>
    expect(screen.getByLabelText('Ir para o dia')).toHaveValue(lisbonDay),
  )
}

function address(router) {
  const { pathname, search } = router.state.location

  return pathname + search
}

describe('the day in the address', () => {
  it('is today in Lisbon without one', async () => {
    const { fetchRows } = await openAgenda()

    expect(fetchRows).toHaveBeenCalledWith('2026-12-18')
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'sexta-feira, 18 de dezembro',
    )
    expect(screen.getByRole('link', { name: 'Hoje' })).toHaveAttribute(
      'aria-current',
      'date',
    )
  })

  it('is today for an invalid day, without a message', async () => {
    const { fetchRows } = await openAgenda(
      busyDay,
      '/gestao/agenda?dia=2026-02-30',
    )

    expect(fetchRows).toHaveBeenCalledWith('2026-12-18')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the year of a day in another year', async () => {
    await openAgenda(busyDay, '/gestao/agenda?dia=2027-01-04')

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'segunda-feira, 4 de janeiro de 2027',
    )
  })

  it('moves to the previous and next day and back to today, keeping the physiotherapist', async () => {
    const { router } = await openAgenda(
      busyDay,
      '/gestao/agenda?fisioterapeuta=duarte',
    )

    await userEvent.click(screen.getByRole('link', { name: 'Dia anterior' }))
    expect(address(router)).toBe(
      '/gestao/agenda?dia=2026-12-17&fisioterapeuta=duarte',
    )
    await shownDay('2026-12-17')

    await userEvent.click(screen.getByRole('link', { name: 'Dia seguinte' }))
    await shownDay('2026-12-18')
    await userEvent.click(screen.getByRole('link', { name: 'Dia seguinte' }))
    expect(address(router)).toBe(
      '/gestao/agenda?dia=2026-12-19&fisioterapeuta=duarte',
    )

    await userEvent.click(screen.getByRole('link', { name: 'Hoje' }))
    expect(address(router)).toBe('/gestao/agenda?fisioterapeuta=duarte')
  })

  it('jumps to a typed day', async () => {
    const { router, fetchRows } = await openAgenda()

    const input = screen.getByLabelText('Ir para o dia')
    expect(input).toHaveValue('2026-12-18')
    await userEvent.clear(input)
    await userEvent.type(input, '2026-12-25')
    await userEvent.click(screen.getByRole('button', { name: 'Ir' }))

    expect(address(router)).toBe('/gestao/agenda?dia=2026-12-25')
    expect(fetchRows).toHaveBeenLastCalledWith('2026-12-25')
  })
})

describe('the physiotherapists', () => {
  it('shows everyone by default, in time order, saying whose each appointment is', async () => {
    await openAgenda()

    expect(appointmentTexts()).toEqual([
      '09:00–09:45Por registarMariaSessão de fisioterapiaJoana Sarmento',
      '09:00–10:00CanceladaRuiSessão de fisioterapiaDuarte Meireles',
      '15:00–15:45ConfirmadaAnaSessão de fisioterapiaDuarte Meireles',
    ])
    expect(screen.getByRole('link', { name: 'Todos' })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  it('keeps a cancelled appointment visible and marked', async () => {
    await openAgenda()

    expect(screen.getByText('Rui')).toHaveClass('line-through')
    expect(screen.getByText('Cancelada')).toBeInTheDocument()
  })

  it('shows one through the address, without their name on each appointment', async () => {
    await openAgenda(busyDay, '/gestao/agenda?fisioterapeuta=duarte')

    expect(appointmentTexts()).toEqual([
      '09:00–10:00CanceladaRuiSessão de fisioterapia',
      '15:00–15:45ConfirmadaAnaSessão de fisioterapia',
    ])
  })

  it('shows everyone for an unknown id', async () => {
    await openAgenda(busyDay, '/gestao/agenda?fisioterapeuta=ninguem')

    expect(appointmentTexts()).toHaveLength(3)
    expect(screen.getByRole('link', { name: 'Todos' })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  it('offers no choice with only one', async () => {
    await openAgenda({
      ...bothPeople,
      physiotherapistRows: [joana],
    })

    expect(
      screen.queryByRole('navigation', { name: 'Fisioterapeuta' }),
    ).toBeNull()
  })

  it('does not hide the appointments of an inactive one', async () => {
    await openAgenda({
      ...busyDay,
      physiotherapistRows: [joana, { ...duarte, active: false }],
    })

    expect(appointmentTexts()).toHaveLength(3)
    expect(screen.getByText('Já não está ativo')).toBeInTheDocument()
  })
})

describe('the way to a new appointment', () => {
  const newAppointmentAddress = () =>
    screen.getByRole('link', { name: 'Marcar consulta' }).getAttribute('href')

  it('starts from the shown day', async () => {
    await openAgenda(busyDay, '/gestao/agenda?dia=2026-12-21')

    expect(newAppointmentAddress()).toBe('/gestao/agenda/nova?dia=2026-12-21')
  })

  it('takes the shown physiotherapist along', async () => {
    await openAgenda(
      busyDay,
      '/gestao/agenda?dia=2026-12-21&fisioterapeuta=duarte',
    )

    expect(newAppointmentAddress()).toBe(
      '/gestao/agenda/nova?dia=2026-12-21&fisioterapeuta=duarte',
    )
  })
})

describe('absences and days', () => {
  it('says who does not work and when someone is away', async () => {
    await openAgenda({
      ...bothPeople,
      workingHourRows: hoursRows('joana'),
      timeOffRows: [
        timeOffRow(
          'joana',
          '2026-12-18T14:30:00Z',
          '2026-12-18T19:30:00Z',
          'Formação',
        ),
      ],
    })

    const people = within(screen.getByRole('list', { name: 'Horários do dia' }))
    expect(people.getByText('Não trabalha neste dia')).toBeInTheDocument()
    expect(
      people.getByText('Ausente das 14:30 às 19:30 (Formação)'),
    ).toBeInTheDocument()
  })

  it('says a whole clinic closure for part of the day', async () => {
    await openAgenda({
      ...bothPeople,
      timeOffRows: [
        timeOffRow(null, '2026-12-18T14:00:00Z', '2026-12-19T00:00:00Z'),
      ],
    })

    expect(
      screen.getAllByText('Clínica fechada a partir das 14:00').length,
    ).toBeGreaterThan(0)
    expect(screen.queryByText('A clínica está fechada neste dia.')).toBeNull()
  })

  it('says an open day without appointments is empty and still shows the free time', async () => {
    await openAgenda(bothPeople)

    expect(screen.getByText('Sem consultas neste dia.')).toBeInTheDocument()
    expect(screen.getAllByText('Livre 10:00–13:00')).toHaveLength(2)
  })

  it('says a holiday is closed, with its name and no timeline', async () => {
    await openAgenda(
      {
        ...bothPeople,
        timeOffRows: [
          timeOffRow(
            null,
            '2026-12-25T00:00:00Z',
            '2026-12-26T00:00:00Z',
            'Feriado: Natal',
          ),
        ],
      },
      '/gestao/agenda?dia=2026-12-25',
    )

    expect(
      screen.getByText('A clínica está fechada neste dia.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Feriado: Natal')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Agenda do dia' })).toBeNull()
    expect(screen.queryByText('Sem consultas neste dia.')).toBeNull()
  })

  it('says a day without working hours is closed', async () => {
    await openAgenda(
      { ...bothPeople, workingHourRows: [] },
      '/gestao/agenda?dia=2026-12-20',
    )

    expect(
      screen.getByText('A clínica está fechada neste dia.'),
    ).toBeInTheDocument()
  })
})

describe('when loading fails', () => {
  it('says so and tries again, never looking like an empty day', async () => {
    const fetchRows = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue(busyDay)
    const router = createMemoryRouter(
      [
        {
          path: '/gestao/agenda',
          Component: AgendaPage,
          loader: createAgendaLoader(fetchRows),
        },
      ],
      { initialEntries: ['/gestao/agenda'] },
    )
    render(<RouterProvider router={router} />)

    const retry = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(
      screen.getByText('Não foi possível carregar a agenda.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Sem consultas neste dia.')).toBeNull()
    expect(screen.queryByText('A clínica está fechada neste dia.')).toBeNull()
    expect(
      screen.getByRole('link', { name: 'Dia seguinte' }),
    ).toBeInTheDocument()

    await userEvent.click(retry)

    expect(await screen.findByText('Maria')).toBeInTheDocument()
  })
})

describe('staying correct while open', () => {
  it('loads again when the window is looked at again', async () => {
    const { fetchRows } = await openAgenda()
    const loadsBefore = fetchRows.mock.calls.length

    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(fetchRows.mock.calls.length).toBe(loadsBefore + 1)
  })
})
