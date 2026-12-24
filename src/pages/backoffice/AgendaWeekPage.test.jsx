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
const windowWidth = { wide: true, listeners: new Set() }

function setWide(wide) {
  windowWidth.wide = wide
  windowWidth.listeners.forEach((listener) => listener())
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  windowWidth.wide = true
  windowWidth.listeners.clear()
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
    get matches() {
      return windowWidth.wide
    },
    addEventListener: (_, listener) => windowWidth.listeners.add(listener),
    removeEventListener: (_, listener) =>
      windowWidth.listeners.delete(listener),
  }))
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function weekdayRows(physiotherapistId, weekdays) {
  return weekdays.flatMap((weekday) =>
    hoursRows(physiotherapistId).map((row) => ({ ...row, weekday })),
  )
}

const weekRows = {
  physiotherapistRows: [joana, duarte],
  workingHourRows: [
    ...weekdayRows('joana', [1, 2, 3, 4, 5]),
    ...weekdayRows('duarte', [2, 3, 4, 5]),
  ],
  appointmentRows: [
    appointmentRow(
      'a',
      'joana',
      '2026-12-15T09:00:00Z',
      '2026-12-15T09:45:00Z',
      'confirmada',
      'Maria',
    ),
    appointmentRow(
      'b',
      'duarte',
      '2026-12-18T15:00:00Z',
      '2026-12-18T15:45:00Z',
      'cancelada',
      'Rui',
    ),
  ],
  timeOffRows: [],
}

async function openAgenda(address, rows = weekRows) {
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

function address(router) {
  const { pathname, search } = router.state.location

  return pathname + search
}

function title() {
  return screen.getByRole('heading', { level: 2 })
}

async function shownTitle(text) {
  await waitFor(() => expect(title()).toHaveTextContent(text))
}

function dayHeadings() {
  return within(screen.getByRole('list', { name: 'Dias da semana' }))
    .getAllByRole('link')
    .map((link) => link.textContent)
}

function weekOf(name) {
  return screen.queryByRole('group', { name: `Semana de ${name}` })
}

function chosen(name) {
  return screen.getByRole('link', { name })
}

describe('the week', () => {
  it('asks for Monday to Sunday only and shows Monday to Saturday', async () => {
    const { fetchRows } = await openAgenda(
      '/gestao/agenda?dia=2026-12-18&vista=semana',
    )

    expect(fetchRows).toHaveBeenCalledWith('2026-12-14', '2026-12-20')
    expect(title()).toHaveTextContent('14 a 19 de dezembro')
    expect(dayHeadings()).toEqual([
      'segunda 14 dez',
      'terça 15 dez',
      'quarta 16 dez',
      'quinta 17 dez',
      'sexta 18 dez Hoje',
      'sábado 19 dez',
    ])
    expect(screen.getByRole('link', { name: /sexta 18 dez/ })).toHaveAttribute(
      'aria-current',
      'date',
    )
  })

  it('shows the first active physiotherapist when none or an unknown one is asked for, never everyone', async () => {
    for (const query of ['vista=semana', 'vista=semana&fisioterapeuta=x']) {
      await openAgenda(`/gestao/agenda?${query}`)

      expect(weekOf('Joana Sarmento')).toBeInTheDocument()
      expect(chosen('Joana Sarmento')).toHaveAttribute('aria-current', 'true')
      expect(screen.queryByRole('link', { name: 'Todos' })).toBeNull()
      expect(screen.getByText('Maria')).toBeInTheDocument()
      expect(screen.queryByText('Rui')).toBeNull()
      document.body.innerHTML = ''
    }
  })

  it('takes the shown physiotherapist to a new appointment, chosen or not', async () => {
    await openAgenda('/gestao/agenda?dia=2026-12-18&vista=semana')

    expect(
      screen.getByRole('link', { name: 'Marcar consulta' }),
    ).toHaveAttribute(
      'href',
      '/gestao/agenda/nova?dia=2026-12-18&fisioterapeuta=joana',
    )
  })

  it('shows one person, with their cancelled appointment marked and their days off said', async () => {
    await openAgenda('/gestao/agenda?vista=semana&fisioterapeuta=duarte')

    expect(weekOf('Duarte Meireles')).toBeInTheDocument()
    expect(screen.getByText('Rui')).toHaveClass('line-through')
    expect(screen.getByText('Cancelada')).toBeInTheDocument()
    expect(screen.getAllByText('Não trabalha neste dia')).toHaveLength(2)
  })

  it('names the only physiotherapist and offers no choice', async () => {
    await openAgenda('/gestao/agenda?vista=semana', {
      ...weekRows,
      physiotherapistRows: [joana],
    })

    expect(screen.getByText('Joana Sarmento')).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Fisioterapeuta' }),
    ).toBeNull()
  })

  it('offers an inactive physiotherapist only in a week with their appointments', async () => {
    const inactive = {
      ...weekRows,
      physiotherapistRows: [joana, { ...duarte, active: false }],
    }

    await openAgenda(
      '/gestao/agenda?vista=semana&fisioterapeuta=duarte',
      inactive,
    )
    expect(screen.getByText('Já não está ativo')).toBeInTheDocument()
    expect(screen.getByText('Rui')).toBeInTheDocument()
    document.body.innerHTML = ''

    await openAgenda('/gestao/agenda?vista=semana&fisioterapeuta=duarte', {
      ...inactive,
      appointmentRows: [],
    })
    expect(weekOf('Joana Sarmento')).toBeInTheDocument()
  })

  it('moves by week, goes to this week and jumps to the week of a date, keeping the person', async () => {
    const { router, fetchRows } = await openAgenda(
      '/gestao/agenda?dia=2026-12-18&fisioterapeuta=duarte&vista=semana',
    )

    await userEvent.click(screen.getByRole('link', { name: 'Semana seguinte' }))
    await shownTitle('21 a 26 de dezembro')
    expect(address(router)).toBe(
      '/gestao/agenda?dia=2026-12-25&fisioterapeuta=duarte&vista=semana',
    )

    await userEvent.click(screen.getByRole('link', { name: 'Semana anterior' }))
    await shownTitle('14 a 19 de dezembro')

    await userEvent.click(screen.getByRole('link', { name: 'Esta semana' }))
    await waitFor(() =>
      expect(address(router)).toBe(
        '/gestao/agenda?fisioterapeuta=duarte&vista=semana',
      ),
    )

    const input = screen.getByLabelText('Ir para o dia')
    await userEvent.clear(input)
    await userEvent.type(input, '2027-01-01')
    await userEvent.click(screen.getByRole('button', { name: 'Ir' }))
    await shownTitle('28 de dezembro de 2026 a 2 de janeiro de 2027')
    expect(address(router)).toBe(
      '/gestao/agenda?dia=2027-01-01&fisioterapeuta=duarte&vista=semana',
    )
    expect(fetchRows).toHaveBeenLastCalledWith('2026-12-28', '2027-01-03')
  })

  it('opens a day in the day view from its heading', async () => {
    const { router } = await openAgenda(
      '/gestao/agenda?fisioterapeuta=duarte&vista=semana',
    )

    await userEvent.click(screen.getByRole('link', { name: /terça 15 dez/ }))

    await shownTitle('terça-feira, 15 de dezembro')
    expect(address(router)).toBe(
      '/gestao/agenda?dia=2026-12-15&fisioterapeuta=duarte',
    )
  })

  it('goes from day to week and back keeping the day, and the person only when one was chosen', async () => {
    const { router } = await openAgenda('/gestao/agenda?dia=2026-12-15')
    const views = () =>
      within(screen.getByRole('navigation', { name: 'Vista da agenda' }))

    await userEvent.click(views().getByRole('link', { name: 'Semana' }))
    await shownTitle('14 a 19 de dezembro')
    expect(address(router)).toBe('/gestao/agenda?dia=2026-12-15&vista=semana')

    await userEvent.click(views().getByRole('link', { name: 'Dia' }))
    await shownTitle('terça-feira, 15 de dezembro')
    expect(address(router)).toBe('/gestao/agenda?dia=2026-12-15')
    expect(chosen('Todos')).toHaveAttribute('aria-current', 'true')

    await userEvent.click(chosen('Duarte Meireles'))
    await waitFor(() =>
      expect(chosen('Duarte Meireles')).toHaveAttribute('aria-current', 'true'),
    )
    await userEvent.click(views().getByRole('link', { name: 'Semana' }))
    await shownTitle('14 a 19 de dezembro')
    expect(weekOf('Duarte Meireles')).toBeInTheDocument()
  })

  it('says an empty week is empty', async () => {
    await openAgenda('/gestao/agenda?vista=semana', {
      ...weekRows,
      appointmentRows: [],
    })

    expect(screen.getByText('Sem consultas nesta semana.')).toBeInTheDocument()
    expect(dayHeadings()).toHaveLength(6)
  })

  it('says a wholly closed week is closed, not empty', async () => {
    await openAgenda('/gestao/agenda?vista=semana', {
      ...weekRows,
      appointmentRows: [],
      timeOffRows: [
        timeOffRow(null, '2026-12-14T00:00Z', '2026-12-21T00:00Z', 'Obras'),
      ],
    })

    expect(
      screen.getByText('A clínica está fechada nesta semana.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Sem consultas nesta semana.')).toBeNull()
  })

  it('never shows a failure as an empty week', async () => {
    const router = createMemoryRouter(
      [
        {
          path: '/gestao/agenda',
          Component: AgendaPage,
          loader: createAgendaLoader(() =>
            Promise.reject(new Error('network')),
          ),
        },
      ],
      { initialEntries: ['/gestao/agenda?vista=semana'] },
    )
    render(<RouterProvider router={router} />)

    expect(
      await screen.findByText('Não foi possível carregar a agenda.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Sem consultas nesta semana.')).toBeNull()
    expect(
      screen.queryByText('A clínica está fechada nesta semana.'),
    ).toBeNull()
  })
})

describe('a narrow window', () => {
  it('shows the day of a week address without a way to choose the week, and the week once wider', async () => {
    windowWidth.wide = false

    const { router } = await openAgenda(
      '/gestao/agenda?dia=2026-12-15&vista=semana',
    )

    expect(title()).toHaveTextContent('terça-feira, 15 de dezembro')
    expect(
      screen.getByRole('list', { name: 'Agenda do dia' }),
    ).toHaveTextContent('Maria')
    expect(
      screen.queryByRole('navigation', { name: 'Vista da agenda' }),
    ).toBeNull()
    expect(screen.queryByRole('list', { name: 'Dias da semana' })).toBeNull()

    act(() => setWide(true))

    expect(title()).toHaveTextContent('14 a 19 de dezembro')
    expect(address(router)).toBe('/gestao/agenda?dia=2026-12-15&vista=semana')
  })

  it('keeps asking for the week while the day changes', async () => {
    windowWidth.wide = false
    const { router } = await openAgenda(
      '/gestao/agenda?dia=2026-12-15&vista=semana',
    )

    await userEvent.click(screen.getByRole('link', { name: 'Dia seguinte' }))

    await shownTitle('quarta-feira, 16 de dezembro')
    expect(address(router)).toBe('/gestao/agenda?dia=2026-12-16&vista=semana')
  })
})
