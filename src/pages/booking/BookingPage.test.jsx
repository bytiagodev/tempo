import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assessmentServiceId } from '@/lib/services'
import { BookingFallback } from '@/pages/booking/BookingFallback'
import { BookingPage } from '@/pages/booking/BookingPage'

const services = [
  {
    id: assessmentServiceId,
    name: 'Avaliação inicial',
    description: 'Conversa, observação e plano.',
    duration_minutes: 60,
    price_cents: 4500,
  },
  {
    id: 'session',
    name: 'Sessão de fisioterapia',
    description: 'Depois da avaliação.',
    duration_minutes: 45,
    price_cents: 3500,
  },
]

const joana = { id: 'joana', full_name: 'Joana Sarmento' }

function openInterval(dayOfMonth, endTime = '11:00') {
  return {
    physiotherapist_id: joana.id,
    starts_at: `2026-12-${dayOfMonth}T09:00:00+00:00`,
    ends_at: `2026-12-${dayOfMonth}T${endTime}:00+00:00`,
  }
}

const tenDays = [15, 16, 17, 18, 19, 21, 22, 23, 24, 26].map((dayOfMonth) =>
  openInterval(dayOfMonth),
)

function booking(overrides) {
  return {
    now: new Date('2026-12-14T08:00:00Z'),
    services,
    physiotherapists: [joana],
    openIntervals: tenDays,
    busyIntervals: [],
    ...overrides,
  }
}

async function renderPage({ path = '/marcar', loader }) {
  const router = createMemoryRouter(
    [{ path: '/marcar', Component: BookingPage, loader }],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
  return router
}

function renderBooking(path, overrides) {
  const loader = () => ({ booking: booking(overrides) })
  return renderPage({ path, loader })
}

function stepHeading() {
  return screen.getByRole('heading', { level: 2 })
}

function dayLinks() {
  return within(screen.getByRole('list')).getAllByRole('link')
}

const takenTimeMessage = 'Esta hora já não está livre. Escolha outra.'
const fullDayMessage = 'Já não há horas livres nesse dia. Escolha outro.'

function timeNames(dayPeriod) {
  return within(screen.getByRole('list', { name: dayPeriod }))
    .getAllByRole('link')
    .map((link) => link.textContent)
}

function follow(name) {
  fireEvent.click(screen.getByRole('link', { name }))
}

describe('BookingPage', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('offers each service with its length, price and description', async () => {
    await renderBooking('/marcar')

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(stepHeading()).toHaveTextContent('Escolha o serviço')
    expect(stepHeading()).toHaveAccessibleDescription('Passo 1 de 4')
    expect(
      screen.getByRole('link', { name: /Avaliação inicial/ }),
    ).toHaveTextContent(/45\s€.*60 min.*Conversa, observação e plano\./)
    expect(
      screen.getByRole('link', { name: /Sessão de fisioterapia/ }),
    ).toHaveAttribute('href', '/marcar?servico=session')
  })

  it('tells a first-time patient to start with the assessment', async () => {
    await renderBooking('/marcar')

    expect(
      screen.getByText('Primeira vez? Comece pela avaliação.'),
    ).toBeInTheDocument()
  })

  it('does not send anyone to an assessment that is turned off', async () => {
    await renderBooking('/marcar', { services: services.slice(1) })

    expect(screen.queryByText(/Comece pela avaliação/)).not.toBeInTheDocument()
  })

  it('does not show that line on the steps after the service', async () => {
    await renderBooking('/marcar?servico=session')

    expect(
      screen.queryByText('Primeira vez? Comece pela avaliação.'),
    ).not.toBeInTheDocument()
  })

  it('leaves the focus alone on first load', async () => {
    await renderBooking('/marcar?servico=session')

    expect(document.body).toHaveFocus()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('moves to the day step and focuses its heading', async () => {
    const router = await renderBooking('/marcar')

    await follow(/Sessão de fisioterapia/)

    const heading = await screen.findByRole('heading', {
      name: 'Escolha o dia',
    })
    await waitFor(() => expect(heading).toHaveFocus())
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
    expect(router.state.location.search).toBe('?servico=session')
  })

  it('focuses the heading again when going back', async () => {
    const router = await renderBooking('/marcar')
    await follow(/Sessão de fisioterapia/)
    await screen.findByRole('heading', { name: 'Escolha o dia' })

    await act(() => router.navigate(-1))

    expect(
      screen.getByRole('heading', { name: 'Escolha o serviço' }),
    ).toHaveFocus()
  })

  it('lists free days with how many times each has', async () => {
    await renderBooking('/marcar?servico=session', {
      openIntervals: [openInterval(15, '09:45'), openInterval(16)],
    })

    const [shortDay, longDay] = dayLinks()

    expect(shortDay).toHaveTextContent(
      'terça-feira, 15 de dezembro 1 hora livre',
    )
    expect(longDay).toHaveTextContent(
      'quarta-feira, 16 de dezembro 3 horas livres',
    )
    expect(shortDay).toHaveAttribute(
      'href',
      '/marcar?servico=session&dia=2026-12-15',
    )
  })

  it('leaves out the days where a longer service does not fit', async () => {
    await renderBooking(`/marcar?servico=${assessmentServiceId}`, {
      openIntervals: [openInterval(15, '09:45'), openInterval(16)],
    })

    expect(dayLinks()).toHaveLength(1)
    expect(dayLinks()[0]).toHaveTextContent('16 de dezembro')
  })

  it('shows eight days, then the rest, focusing the first new one', async () => {
    await renderBooking('/marcar?servico=session')
    expect(dayLinks()).toHaveLength(8)

    fireEvent.click(screen.getByRole('button', { name: 'Ver mais dias' }))

    expect(dayLinks()).toHaveLength(10)
    expect(dayLinks()[8]).toHaveFocus()
    expect(
      screen.queryByRole('button', { name: 'Ver mais dias' }),
    ).not.toBeInTheDocument()
  })

  it('has no button when every free day is already shown', async () => {
    await renderBooking('/marcar?servico=session', {
      openIntervals: tenDays.slice(0, 8),
    })

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('points to the phone when no day is free', async () => {
    await renderBooking('/marcar?servico=session', { openIntervals: [] })

    expect(screen.getByText(/nos próximos 28 dias/)).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'ligue para a clínica' }),
    ).toHaveAttribute('href', 'tel:000000000')
  })

  it('points to the phone when nothing can be booked online', async () => {
    await renderBooking('/marcar', { services: [] })

    expect(screen.getByText(/não é possível marcar online/)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'ligue para a clínica' }),
    ).toBeInTheDocument()
  })

  it('lists the free times of the day, split into morning and afternoon', async () => {
    await renderBooking('/marcar?servico=session&dia=2026-12-16', {
      openIntervals: [
        openInterval(16, '10:15'),
        {
          physiotherapist_id: joana.id,
          starts_at: '2026-12-16T14:30:00+00:00',
          ends_at: '2026-12-16T16:00:00+00:00',
        },
      ],
    })

    expect(stepHeading()).toHaveTextContent('Escolha a hora')
    expect(stepHeading()).toHaveAccessibleDescription('Passo 3 de 4')
    expect(timeNames('Manhã')).toEqual(['09:00', '09:30'])
    expect(timeNames('Tarde')).toEqual(['14:30', '15:00'])
    expect(screen.getByRole('link', { name: '14:30' })).toHaveAttribute(
      'href',
      '/marcar?servico=session&dia=2026-12-16&hora=14%3A30',
    )
  })

  it('leaves out the afternoon on a Saturday morning', async () => {
    await renderBooking('/marcar?servico=session&dia=2026-12-19')

    expect(
      screen.getByRole('heading', { level: 3, name: 'Manhã' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Tarde' }),
    ).not.toBeInTheDocument()
  })

  it('moves to the patient details after a time is chosen', async () => {
    await renderBooking('/marcar?servico=session&dia=2026-12-16')

    await follow('09:30')

    const heading = await screen.findByRole('heading', {
      name: 'Dados da marcação',
    })
    await waitFor(() => expect(heading).toHaveFocus())
    expect(
      screen.getByRole('button', { name: 'Marcar consulta' }),
    ).toBeInTheDocument()
  })

  it('says a taken time is gone, until another is chosen', async () => {
    await renderBooking('/marcar?servico=session&dia=2026-12-16&hora=09:30', {
      busyIntervals: [openInterval(16, '09:45')],
    })

    expect(screen.getByText(takenTimeMessage)).toBeVisible()
    expect(stepHeading()).toHaveTextContent('Escolha a hora')
    expect(stepHeading()).toHaveAccessibleDescription(
      `Passo 3 de 4 ${takenTimeMessage}`,
    )
    expect(stepHeading()).toHaveFocus()

    await follow('10:00')

    expect(
      await screen.findByRole('heading', { name: 'Dados da marcação' }),
    ).toHaveAccessibleDescription('Passo 4 de 4')
    expect(screen.queryByText(takenTimeMessage)).not.toBeInTheDocument()
  })

  it('says a full day is gone, until another is chosen', async () => {
    await renderBooking('/marcar?servico=session&dia=2026-12-20')

    expect(screen.getByText(fullDayMessage)).toBeVisible()
    expect(stepHeading()).toHaveTextContent('Escolha o dia')
    expect(stepHeading()).toHaveAccessibleDescription(
      `Passo 2 de 4 ${fullDayMessage}`,
    )
    expect(stepHeading()).toHaveFocus()

    await follow(/16 de dezembro/)

    await screen.findByRole('heading', { name: 'Escolha a hora' })
    expect(screen.queryByText(fullDayMessage)).not.toBeInTheDocument()
  })

  it('has no message about a full day when no day is free', async () => {
    await renderBooking('/marcar?servico=session&dia=2026-12-16', {
      openIntervals: [],
    })

    expect(screen.getByText(/nos próximos 28 dias/)).toBeInTheDocument()
    expect(screen.queryByText(fullDayMessage)).not.toBeInTheDocument()
  })

  it.each([
    '/marcar?servico=session&dia=ontem',
    '/marcar?servico=session&dia=2026-12-16&hora=abc',
  ])('has no message for %s', async (path) => {
    await renderBooking(path)

    expect(stepHeading()).toHaveAccessibleDescription(/^Passo \d de 4$/)
    expect(document.body).toHaveFocus()
  })

  it('says the time is gone when it is taken at the moment of choosing', async () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue({
        booking: booking({ busyIntervals: [openInterval(16, '09:30')] }),
      })
    await renderPage({ path: '/marcar?servico=session&dia=2026-12-16', loader })

    await follow('09:00')

    expect(await screen.findByText(takenTimeMessage)).toBeInTheDocument()
    await waitFor(() => expect(stepHeading()).toHaveFocus())
    expect(
      screen.queryByRole('link', { name: '09:00' }),
    ).not.toBeInTheDocument()
  })

  it.each([
    ['the time', openInterval(16, '09:30'), 'Escolha a hora', takenTimeMessage],
    ['the whole day', openInterval(16), 'Escolha o dia', fullDayMessage],
  ])(
    'goes back when new availability no longer has %s',
    async (_case, busyInterval, title, message) => {
      const loader = vi
        .fn()
        .mockReturnValueOnce({ booking: booking() })
        .mockReturnValue({
          booking: booking({ busyIntervals: [busyInterval] }),
        })
      const router = await renderPage({
        path: '/marcar?servico=session&dia=2026-12-16&hora=09:00',
        loader,
      })
      expect(stepHeading()).toHaveTextContent('Dados da marcação')

      await act(() => router.revalidate())

      expect(stepHeading()).toHaveTextContent(title)
      expect(stepHeading()).toHaveFocus()
      expect(screen.getByText(message)).toBeVisible()
    },
  )

  it('summarises the choices, each with a way back to its step', async () => {
    await renderBooking('/marcar?servico=session&dia=2026-12-16&hora=09:30')

    const summary = within(
      screen.getByRole('region', { name: 'As suas escolhas' }),
    )
    expect(summary.getByText('Sessão de fisioterapia')).toBeInTheDocument()
    expect(
      summary.getByText('quarta-feira, 16 de dezembro'),
    ).toBeInTheDocument()
    expect(summary.getByText('09:30')).toBeInTheDocument()
    expect(
      summary.getByRole('link', { name: 'Alterar o serviço' }),
    ).toHaveAttribute('href', '/marcar')
    expect(
      summary.getByRole('link', { name: 'Alterar o dia' }),
    ).toHaveAttribute('href', '/marcar?servico=session')
    expect(
      summary.getByRole('link', { name: 'Alterar a hora' }),
    ).toHaveAttribute('href', '/marcar?servico=session&dia=2026-12-16')
  })

  it('returns to the day step from the summary', async () => {
    await renderBooking('/marcar?servico=session&dia=2026-12-16')

    await follow('Alterar o dia')

    const heading = await screen.findByRole('heading', {
      name: 'Escolha o dia',
    })
    await waitFor(() => expect(heading).toHaveFocus())
  })

  it.each([
    ['/marcar?servico=unknown&dia=2026-12-16', 'Escolha o serviço'],
    ['/marcar?servico=session&dia=2026-12-01', 'Escolha o dia'],
  ])('lands on the right step for %s', async (path, title) => {
    await renderBooking(path)

    expect(stepHeading()).toHaveTextContent(title)
  })

  it('points to the phone when loading fails', async () => {
    await renderPage({ loader: () => ({ booking: null }) })

    expect(
      screen.getByText(/Não foi possível carregar a marcação/),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'ligue para a clínica' }),
    ).toHaveAttribute('href', 'tel:000000000')
  })

  it('leaves the focus alone when the first load fails', async () => {
    await renderPage({ loader: () => ({ booking: null }) })

    expect(document.body).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeVisible()
  })

  it('focuses the failure when loading fails between steps', async () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue({ booking: null })
    await renderPage({ loader })

    await follow(/Sessão de fisioterapia/)

    await waitFor(() =>
      expect(
        screen.getByText(/Não foi possível carregar a marcação/),
      ).toHaveFocus(),
    )
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('tries again with the same choices, then focuses the step', async () => {
    let finishRetry
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValueOnce({ booking: null })
      .mockReturnValueOnce({ booking: null })
      .mockReturnValue(
        new Promise((resolve) => {
          finishRetry = resolve
        }),
      )
    const router = await renderPage({ loader })
    await follow(/Sessão de fisioterapia/)
    const retryButton = await screen.findByRole('button', {
      name: 'Tentar de novo',
    })

    await act(async () => fireEvent.click(retryButton))

    expect(retryButton).toHaveTextContent('Tentar de novo')

    fireEvent.click(retryButton)

    expect(retryButton).toHaveTextContent('A carregar')
    expect(retryButton).toHaveAttribute('aria-disabled', 'true')

    await act(async () => finishRetry({ booking: booking() }))

    expect(screen.getByRole('heading', { name: 'Escolha o dia' })).toHaveFocus()
    expect(router.state.location.search).toBe('?servico=session')
    expect(loader).toHaveBeenCalledTimes(4)
  })

  it('says it is loading while the next step is on its way', async () => {
    let finishLoading
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue(
        new Promise((resolve) => {
          finishLoading = resolve
        }),
      )
    await renderPage({ loader })

    await follow(/Sessão de fisioterapia/)

    expect(screen.getByRole('status')).toHaveTextContent('A carregar.')

    await act(async () => finishLoading({ booking: booking() }))

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(loader).toHaveBeenCalledTimes(2)
  })
})

describe('BookingFallback', () => {
  it('keeps the page heading while the first load runs', () => {
    render(<BookingFallback />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Marcar consulta' }),
    ).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent(
      'A carregar a marcação.',
    )
  })
})
