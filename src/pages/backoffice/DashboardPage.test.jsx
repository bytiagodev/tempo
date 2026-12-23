import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { refreshIntervalMilliseconds } from '@/hooks/useRevalidateWhileOpen'
import { buildDashboard } from '@/lib/dashboard'
import { createDashboardLoader } from '@/lib/dashboardLoader'
import { DashboardPage } from '@/pages/backoffice/DashboardPage'

function row(
  id,
  startsAt,
  status = 'confirmada',
  patientName = `Paciente ${id}`,
) {
  return {
    id,
    starts_at: startsAt,
    ends_at: new Date(new Date(startsAt).getTime() + 45 * 60000).toISOString(),
    status,
    physiotherapist_id: 'joana',
    physiotherapists: { full_name: 'Joana Sarmento' },
    patients: { full_name: patientName },
    services: { name: 'Sessão de fisioterapia' },
  }
}

const now = new Date('2026-12-18T10:00:00Z')

function dashboardFor({
  todayRows = [],
  upcomingRows = [],
  physiotherapistRows = [{ id: 'joana', active: true }],
}) {
  return buildDashboard({ now, todayRows, upcomingRows, physiotherapistRows })
}

function renderPage(loader) {
  const router = createMemoryRouter(
    [{ path: '/gestao', Component: DashboardPage, loader }],
    { initialEntries: ['/gestao'] },
  )
  render(<RouterProvider router={router} />)
}

function renderDashboard(rows) {
  renderPage(async () => ({ dashboard: dashboardFor(rows) }))
}

function countPairs() {
  return [...document.querySelectorAll('dl > div')].map((count) => [
    count.querySelector('dt').textContent,
    count.querySelector('dd').textContent,
  ])
}

afterEach(() => {
  vi.useRealTimers()
})

describe('a day with appointments', () => {
  const rows = {
    todayRows: [
      row('c', '2026-12-18T14:30:00Z'),
      row('a', '2026-12-18T09:00:00Z', 'concluida'),
      row('b', '2026-12-18T11:00:00Z', 'cancelada'),
      row('d', '2026-12-18T15:30:00Z', 'faltou'),
    ],
    upcomingRows: [row('c', '2026-12-18T14:30:00Z')],
  }

  it('lists them in time order with time, patient, service and status as text', async () => {
    renderDashboard(rows)

    const list = await screen.findByRole('list')
    const items = within(list).getAllByRole('listitem')

    expect(items.map((item) => item.textContent)).toEqual([
      '09:00Paciente aSessão de fisioterapiaConcluída',
      '11:00Paciente bSessão de fisioterapiaCancelada',
      '14:30Paciente cSessão de fisioterapiaConfirmada',
      '15:30Paciente dSessão de fisioterapiaFaltou',
    ])
    expect(within(items[0]).getByText('09:00')).toHaveAttribute(
      'datetime',
      '2026-12-18T09:00:00Z',
    )
  })

  it('keeps the cancelled appointment in the list and says so', async () => {
    renderDashboard(rows)

    const cancelled = within(await screen.findByRole('list')).getByText(
      'Paciente b',
    )

    expect(cancelled).toHaveClass('line-through')
    expect(screen.getAllByText('Cancelada')).toHaveLength(1)
  })

  it('counts each status, agreeing with the list', async () => {
    renderDashboard(rows)
    await screen.findByRole('list')

    expect(countPairs()).toEqual([
      ['Confirmadas', '1'],
      ['Por registar', '0'],
      ['Concluídas', '1'],
      ['Faltas', '1'],
      ['Canceladas', '1'],
    ])
  })

  it('names the next confirmed patient today with time and service', async () => {
    renderDashboard(rows)

    const next = await screen.findByRole('region', { name: 'Próxima consulta' })

    expect(within(next).getByText('hoje, 14:30')).toBeInTheDocument()
    expect(within(next).getByText('Paciente c')).toBeInTheDocument()
    expect(within(next).getByText('Sessão de fisioterapia')).toBeInTheDocument()
  })

  it('shows the Lisbon day and the headings in order', async () => {
    renderDashboard(rows)

    await screen.findByRole('list')

    expect(screen.getByText('sexta-feira, 18 de dezembro')).toBeInTheDocument()
    expect(
      screen.getAllByRole('heading').map((heading) => heading.textContent),
    ).toEqual(['Painel', 'Próxima consulta', 'Hoje'])
  })
})

describe('a day without appointments', () => {
  it('says so in one line and still shows the next patient with the day', async () => {
    renderDashboard({
      upcomingRows: [row('a', '2026-12-21T09:00:00Z', 'confirmada', 'Maria')],
    })

    expect(await screen.findByText('Sem consultas hoje.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
    const next = screen.getByRole('region', { name: 'Próxima consulta' })
    expect(
      within(next).getByText('segunda-feira, 21 de dezembro, 09:00'),
    ).toBeInTheDocument()
    expect(within(next).getByText('Maria')).toBeInTheDocument()
  })

  it('shows zero for every status', async () => {
    renderDashboard({})

    await screen.findByText('Sem consultas hoje.')

    expect(
      screen.getAllByRole('definition').map((count) => count.textContent),
    ).toEqual(['0', '0', '0', '0', '0'])
  })

  it('says there is no next patient when nothing is confirmed at all', async () => {
    renderDashboard({})

    expect(
      await screen.findByText('Não há consultas confirmadas.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Sem consultas hoje.')).toBeInTheDocument()
  })
})

describe('a day with only cancelled appointments', () => {
  it('lists them, counts them and has no next patient', async () => {
    renderDashboard({
      todayRows: [
        row('a', '2026-12-18T09:00:00Z', 'cancelada'),
        row('b', '2026-12-18T11:00:00Z', 'cancelada'),
      ],
    })

    const items = within(await screen.findByRole('list')).getAllByRole(
      'listitem',
    )

    expect(items).toHaveLength(2)
    expect(screen.queryByText('Sem consultas hoje.')).toBeNull()
    expect(
      screen.getByText('Não há consultas confirmadas.'),
    ).toBeInTheDocument()
    expect(countPairs()).toContainEqual(['Canceladas', '2'])
  })
})

describe('links to the agenda', () => {
  const rows = {
    todayRows: [
      row('a', '2026-12-18T08:00:00Z'),
      row('b', '2026-12-18T14:00:00Z'),
    ],
    upcomingRows: [row('b', '2026-12-18T14:00:00Z')],
  }

  it('opens the agenda on the day with that appointment open, from each row and from the next patient', async () => {
    renderDashboard(rows)

    const list = await screen.findByRole('list')
    const links = within(list).getAllByRole('link')

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/gestao/agenda?dia=2026-12-18&consulta=a',
      '/gestao/agenda?dia=2026-12-18&consulta=b',
    ])
    const next = screen.getByRole('region', { name: 'Próxima consulta' })
    expect(within(next).getByRole('link')).toHaveAttribute(
      'href',
      '/gestao/agenda?dia=2026-12-18&consulta=b',
    )
  })

  it('uses the day of the next appointment, not today', async () => {
    renderDashboard({
      upcomingRows: [row('a', '2026-12-21T09:00:00Z')],
    })

    const next = await screen.findByRole('region', { name: 'Próxima consulta' })

    expect(within(next).getByRole('link')).toHaveAttribute(
      'href',
      '/gestao/agenda?dia=2026-12-21&consulta=a',
    )
  })

  it('marks an ended confirmed appointment "Por registar" and counts it apart', async () => {
    renderDashboard(rows)

    const items = within(await screen.findByRole('list')).getAllByRole(
      'listitem',
    )

    expect(within(items[0]).getByText('Por registar')).toBeInTheDocument()
    expect(within(items[1]).getByText('Confirmada')).toBeInTheDocument()
    expect(countPairs()).toContainEqual(['Confirmadas', '1'])
    expect(countPairs()).toContainEqual(['Por registar', '1'])
  })

  it('names the physiotherapist in the list and the next patient when there are two', async () => {
    renderDashboard({
      ...rows,
      physiotherapistRows: [
        { id: 'joana', active: true },
        { id: 'duarte', active: true },
      ],
    })

    const list = await screen.findByRole('list')

    expect(within(list).getAllByText('Joana Sarmento')).toHaveLength(2)
    const next = screen.getByRole('region', { name: 'Próxima consulta' })
    expect(within(next).getByText('Joana Sarmento')).toBeInTheDocument()
  })

  it('names nobody with only one physiotherapist', async () => {
    renderDashboard(rows)

    await screen.findByRole('list')

    expect(screen.queryByText('Joana Sarmento')).toBeNull()
  })
})

describe('long names', () => {
  it('allow the line to break anywhere instead of widening the page', async () => {
    const longName = 'A'.repeat(120)
    renderDashboard({
      todayRows: [row('a', '2026-12-18T09:00:00Z', 'confirmada', longName)],
    })

    expect(await screen.findByText(longName)).toHaveClass('wrap-anywhere')
  })
})

describe('when loading fails', () => {
  it('says so and offers "Tentar de novo", never an empty day', async () => {
    const fetchRows = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue({
        now,
        todayRows: [row('a', '2026-12-18T09:00:00Z')],
        upcomingRows: [],
      })
    renderPage(createDashboardLoader(fetchRows))

    const retry = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(
      screen.getByText('Não foi possível carregar as consultas.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Sem consultas hoje.')).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Painel' }),
    ).toBeInTheDocument()

    await userEvent.click(retry)

    expect(await screen.findByRole('list')).toBeInTheDocument()
    expect(fetchRows).toHaveBeenCalledTimes(2)
  })
})

describe('staying correct while open', () => {
  async function openPage() {
    const loader = vi.fn(async () => ({ dashboard: dashboardFor({}) }))
    await act(async () => renderPage(loader))
    return loader
  }

  it('loads again when the window is looked at again', async () => {
    const loader = await openPage()
    await screen.findByText('Sem consultas hoje.')
    const loadsBefore = loader.mock.calls.length

    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(loader.mock.calls.length).toBe(loadsBefore + 1)
  })

  it('loads again every five minutes while it stays open', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const loader = await openPage()
    await screen.findByText('Sem consultas hoje.')
    const loadsBefore = loader.mock.calls.length

    await act(async () => {
      await vi.advanceTimersByTimeAsync(refreshIntervalMilliseconds - 1)
    })
    expect(loader.mock.calls.length).toBe(loadsBefore)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(loader.mock.calls.length).toBe(loadsBefore + 1)
  })
})
