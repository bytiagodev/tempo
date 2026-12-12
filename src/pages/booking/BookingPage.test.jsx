import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BookingFallback, BookingPage } from '@/pages/booking/BookingPage'

const services = [
  {
    id: 'assessment',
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

function openInterval(dayOfMonth, endTime = '11:00') {
  return {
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

  it('leaves the focus alone on first load', async () => {
    await renderBooking('/marcar?servico=session')

    expect(document.body).toHaveFocus()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('moves to the day step and focuses its heading', async () => {
    const router = await renderBooking('/marcar')

    await follow(/Sessão de fisioterapia/)

    expect(
      await screen.findByRole('heading', { name: 'Escolha o dia' }),
    ).toHaveFocus()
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
    await renderBooking('/marcar?servico=assessment', {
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
    expect(screen.getByRole('link', { name: '000 000 000' })).toHaveAttribute(
      'href',
      'tel:000000000',
    )
  })

  it('points to the phone when nothing can be booked online', async () => {
    await renderBooking('/marcar', { services: [] })

    expect(screen.getByText(/não é possível marcar online/)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: '000 000 000' }),
    ).toBeInTheDocument()
  })

  it('shows the placeholder for the time once service and day are chosen', async () => {
    await renderBooking('/marcar?servico=session&dia=2026-12-16')

    expect(stepHeading()).toHaveTextContent('Escolha a hora')
    expect(stepHeading()).toHaveAccessibleDescription('Passo 3 de 4')
    expect(
      screen.getByText('Este passo ainda está em construção.'),
    ).toBeInTheDocument()
  })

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

    expect(
      await screen.findByRole('heading', { name: 'Escolha o dia' }),
    ).toHaveFocus()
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
    expect(screen.getByRole('link', { name: '000 000 000' })).toHaveAttribute(
      'href',
      'tel:000000000',
    )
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
