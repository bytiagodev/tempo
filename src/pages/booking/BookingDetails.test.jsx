import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shouldReloadBooking } from '@/lib/bookingRevalidation'
import { BookingConfirmationPage } from '@/pages/booking/BookingConfirmationPage'
import { BookingPage } from '@/pages/booking/BookingPage'

const service = {
  id: 'session',
  name: 'Sessão de fisioterapia',
  description: 'Depois da avaliação.',
  duration_minutes: 45,
  price_cents: 3500,
}
const otherService = {
  ...service,
  id: 'assessment',
  name: 'Avaliação inicial',
}

const joana = { id: 'joana', full_name: 'Joana Sarmento' }

const openMorning = {
  physiotherapist_id: joana.id,
  starts_at: '2026-12-16T09:00:00+00:00',
  ends_at: '2026-12-16T11:00:00+00:00',
}
const nineTaken = {
  physiotherapist_id: joana.id,
  starts_at: '2026-12-16T09:00:00+00:00',
  ends_at: '2026-12-16T09:30:00+00:00',
}
const appointmentStart = '2026-12-16T09:00:00.000Z'
const detailsPath = '/marcar?servico=session&dia=2026-12-16&hora=09:00'

const takenTimeMessage = 'Esta hora já não está livre. Escolha outra.'
const genericFailure = /Não foi possível fazer a marcação/

function booking(overrides) {
  return {
    now: new Date('2026-12-14T08:00:00Z'),
    services: [otherService, service],
    physiotherapists: [joana],
    openIntervals: [openMorning],
    busyIntervals: [],
    ...overrides,
  }
}

function booked() {
  return {
    outcome: 'booked',
    reference: 'TP-AB12',
    service,
    physiotherapistId: joana.id,
    physiotherapistName: joana.full_name,
    appointmentStart,
  }
}

function refused(outcome) {
  return { outcome, service, physiotherapistId: joana.id, appointmentStart }
}

async function renderPage({
  path = detailsPath,
  initialEntries = [path],
  loader = () => ({ booking: booking() }),
  action = () => booked(),
} = {}) {
  const sentRequests = []
  const router = createMemoryRouter(
    [
      {
        path: '/marcar',
        Component: BookingPage,
        loader,
        shouldRevalidate: shouldReloadBooking,
        action: async ({ request }) => {
          sentRequests.push(await request.json())
          return action()
        },
      },
      { path: '/marcar/confirmada', Component: BookingConfirmationPage },
      { path: '/', Component: () => <h1>Início</h1> },
    ],
    { initialEntries },
  )
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
  return { router, sentRequests }
}

function nameInput() {
  return screen.getByRole('textbox', { name: 'Nome de quem vem à consulta' })
}

function phoneInput() {
  return screen.getByRole('textbox', { name: 'Telemóvel de contacto' })
}

function submitButton() {
  return screen.getByRole('button', { name: /Marcar consulta|A enviar/ })
}

async function fillDetails({
  fullName = 'Ana Exemplo',
  phone = '912345678',
} = {}) {
  await userEvent.type(nameInput(), fullName)
  await userEvent.type(phoneInput(), phone)
}

async function submit() {
  await userEvent.click(submitButton())
}

async function expectAnnounced(message) {
  await waitFor(() =>
    expect(screen.getByRole('alert')).toHaveTextContent(message),
  )
}

describe('booking details', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('warns that the clinic is fictional, above the two fields', async () => {
    await renderPage()

    expect(
      screen.getByText(
        'Esta clínica é fictícia e a marcação não é real. Use um nome e um telemóvel inventados.',
      ),
    ).toBeVisible()
    expect(nameInput()).toHaveAttribute('autocomplete', 'off')
    expect(phoneInput()).toHaveAttribute('type', 'tel')
    expect(phoneInput()).toHaveAttribute('autocomplete', 'tel')
    expect(screen.getAllByRole('textbox')).toHaveLength(2)
  })

  it('asks for both details and focuses the first one', async () => {
    const { sentRequests } = await renderPage()

    await submit()

    expect(nameInput()).toHaveAccessibleDescription('Escreva o nome.')
    expect(phoneInput()).toHaveAccessibleDescription('Escreva o telemóvel.')
    expect(nameInput()).toHaveFocus()
    expect(sentRequests).toEqual([])
  })

  it('rejects an invalid phone until it is corrected', async () => {
    const { sentRequests } = await renderPage()
    await fillDetails({ phone: '12345' })

    await submit()

    expect(phoneInput()).toHaveAttribute('aria-invalid', 'true')
    expect(phoneInput()).toHaveFocus()
    expect(sentRequests).toEqual([])

    await userEvent.clear(phoneInput())
    await userEvent.type(phoneInput(), '912345678')

    expect(phoneInput()).not.toHaveAttribute('aria-invalid')
  })

  it('sends the cleaned name and phone for the chosen time', async () => {
    const { sentRequests } = await renderPage()
    await fillDetails({
      fullName: '  Ana   Exemplo ',
      phone: '+351 912 345 678',
    })

    await submit()

    await screen.findByRole('heading', { name: 'Consulta marcada' })
    expect(sentRequests).toEqual([
      {
        fullName: 'Ana Exemplo',
        phone: '912345678',
        honeypot: '',
        service,
        physiotherapistId: joana.id,
        appointmentStart,
      },
    ])
  })

  it('keeps the hidden field out of reach and passes on what fills it', async () => {
    const { sentRequests } = await renderPage()
    const honeypot = document.querySelector('input[name="honeypot"]')
    expect(honeypot).toHaveAttribute('tabindex', '-1')
    expect(honeypot).toHaveAttribute('autocomplete', 'off')
    expect(honeypot.parentElement).toHaveAttribute('inert')
    expect(honeypot.parentElement).toHaveAttribute('aria-hidden', 'true')

    await fillDetails()
    fireEvent.change(honeypot, { target: { value: 'robot' } })
    await submit()

    await screen.findByRole('heading', { name: 'Consulta marcada' })
    expect(sentRequests[0].honeypot).toBe('robot')
  })

  it('sends once however often it is submitted, keeping the focus', async () => {
    let answer
    const action = () =>
      new Promise((resolve) => {
        answer = resolve
      })
    const { sentRequests } = await renderPage({ action })
    await fillDetails()

    await userEvent.dblClick(submitButton())
    await userEvent.type(nameInput(), '{Enter}')
    await userEvent.click(submitButton())

    expect(submitButton()).toHaveTextContent('A enviar')
    expect(submitButton()).toHaveAttribute('aria-disabled', 'true')
    expect(submitButton()).toHaveFocus()
    expect(sentRequests).toHaveLength(1)

    await act(async () => answer(refused('failed')))
    expect(submitButton()).toHaveTextContent('Marcar consulta')
  })

  it('goes to the confirmation without saying the time is gone', async () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue({ booking: booking({ busyIntervals: [nineTaken] }) })
    const { router } = await renderPage({ loader })
    const shownMessages = []
    const observer = new MutationObserver(() => {
      shownMessages.push(screen.queryByText(takenTimeMessage))
    })
    observer.observe(document.body, { childList: true, subtree: true })
    await fillDetails()

    await submit()

    const heading = await screen.findByRole('heading', {
      name: 'Consulta marcada',
    })
    observer.disconnect()
    await waitFor(() => expect(heading).toHaveFocus())
    expect(screen.getByText('TP-AB12')).toBeVisible()
    expect(shownMessages.filter(Boolean)).toEqual([])
    expect(loader).toHaveBeenCalledTimes(1)
    expect(router.state.historyAction).toBe('REPLACE')
    expect(router.state.location.pathname).toBe('/marcar/confirmada')
    expect(router.state.location.search).toBe('')
    expect(router.state.location.state).toEqual({
      reference: 'TP-AB12',
      service,
      physiotherapistName: joana.full_name,
      appointmentStart,
    })
  })

  it.each([
    [
      'too_many_bookings',
      /Este telemóvel já tem 2 marcações futuras. Para marcar mais consultas, ligue para a clínica\./,
    ],
    [
      'failed',
      /Não foi possível fazer a marcação. Tente de novo ou ligue para a clínica\./,
    ],
    ['service_unavailable', genericFailure],
    ['slot_unavailable', /Esta hora já não está livre\. Escolha outra\./],
  ])('announces %s and keeps what was typed', async (outcome, message) => {
    await renderPage({ action: () => refused(outcome) })
    await fillDetails()

    await submit()

    await expectAnnounced(message)
    expect(nameInput()).toHaveValue('Ana Exemplo')
    expect(phoneInput()).toHaveValue('912345678')
    expect(submitButton()).toHaveFocus()
  })

  it('does not reload after a failure, so no network keeps the form', async () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue({ booking: null })
    await renderPage({ loader, action: () => refused('failed') })
    await fillDetails()

    await submit()

    await expectAnnounced(genericFailure)
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it('offers the other times when the server alone says one is gone', async () => {
    await renderPage({ action: () => refused('slot_unavailable') })
    await fillDetails()

    await submit()

    expect(
      await screen.findByRole('link', { name: 'Ver horas livres' }),
    ).toHaveAttribute('href', '/marcar?servico=session&dia=2026-12-16')
  })

  it('returns to the times when one is taken, keeping what was typed', async () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue({ booking: booking({ busyIntervals: [nineTaken] }) })
    await renderPage({ loader, action: () => refused('slot_unavailable') })
    await fillDetails()

    await submit()

    const heading = await screen.findByRole('heading', {
      name: 'Escolha a hora',
    })
    await waitFor(() => expect(heading).toHaveFocus())
    expect(screen.getByText(takenTimeMessage)).toBeVisible()

    await userEvent.click(screen.getByRole('link', { name: '09:30' }))
    await screen.findByRole('heading', { name: 'Dados da marcação' })

    expect(nameInput()).toHaveValue('Ana Exemplo')
    expect(phoneInput()).toHaveValue('912345678')
    expect(screen.queryByText(takenTimeMessage)).not.toBeInTheDocument()
  })

  it('moves to the day step when the whole day is gone', async () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue({ booking: booking({ busyIntervals: [openMorning] }) })
    await renderPage({ loader, action: () => refused('slot_unavailable') })
    await fillDetails()

    await submit()

    expect(await screen.findByText(/nos próximos 28 dias/)).toBeInTheDocument()
  })

  it('says the day is full when the refused time was the last one that day', async () => {
    const nextMorning = {
      physiotherapist_id: joana.id,
      starts_at: '2026-12-17T09:00:00+00:00',
      ends_at: '2026-12-17T11:00:00+00:00',
    }
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue({
        booking: booking({
          openIntervals: [openMorning, nextMorning],
          busyIntervals: [openMorning],
        }),
      })
    await renderPage({ loader, action: () => refused('slot_unavailable') })
    await fillDetails()

    await submit()

    const heading = await screen.findByRole('heading', {
      name: 'Escolha o dia',
    })
    await waitFor(() => expect(heading).toHaveFocus())
    expect(heading).toHaveAccessibleDescription(
      /Já não há horas livres nesse dia\. Escolha outro\./,
    )
    expect(
      screen.getByRole('link', { name: /17 de dezembro/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /16 de dezembro/ }),
    ).not.toBeInTheDocument()
  })

  it('goes where the new data says when the service is gone', async () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue({ booking: booking({ services: [otherService] }) })
    await renderPage({ loader, action: () => refused('service_unavailable') })
    await fillDetails()

    await submit()

    expect(
      await screen.findByRole('heading', { name: 'Escolha o serviço' }),
    ).toBeInTheDocument()
  })

  it('keeps what was typed when going back to the times', async () => {
    await renderPage()
    await fillDetails()

    await userEvent.click(screen.getByRole('link', { name: 'Alterar a hora' }))
    await userEvent.click(await screen.findByRole('link', { name: '09:30' }))
    await screen.findByRole('heading', { name: 'Dados da marcação' })

    expect(nameInput()).toHaveValue('Ana Exemplo')
    expect(phoneInput()).toHaveValue('912345678')
  })

  it('still confirms when the visitor moved on while it was sending', async () => {
    let answer
    const action = () =>
      new Promise((resolve) => {
        answer = resolve
      })
    await renderPage({ action })
    await fillDetails()
    await submit()
    await userEvent.click(screen.getByRole('link', { name: 'Alterar a hora' }))

    await act(async () => answer(booked()))

    expect(
      await screen.findByRole('heading', { name: 'Consulta marcada' }),
    ).toBeInTheDocument()
  })

  it('sends the confirmation page back to the start when opened directly', async () => {
    const { router } = await renderPage({ path: '/marcar/confirmada' })

    expect(
      await screen.findByRole('heading', { name: 'Escolha o serviço' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/marcar')
  })

  it.each([
    ['only a reference', { reference: 'TP-AB12' }],
    [
      'an impossible time',
      { reference: 'TP-AB12', service, appointmentStart: 'amanhã' },
    ],
  ])('starts again when the state has %s', async (_case, state) => {
    const { router } = await renderPage({
      initialEntries: [{ pathname: '/marcar/confirmada', state }],
    })

    expect(
      await screen.findByRole('heading', { name: 'Escolha o serviço' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/marcar')
  })

  it('shows what was booked, what to do next and that it is not real', async () => {
    await renderPage()
    await fillDetails()

    await submit()

    await screen.findByRole('heading', { name: 'Consulta marcada' })
    const summary = within(
      screen.getByRole('region', { name: 'A sua consulta' }),
    )
    expect(summary.getByText('Sessão de fisioterapia')).toBeInTheDocument()
    expect(summary.getByText('Joana Sarmento')).toBeInTheDocument()
    expect(
      summary.getByText('quarta-feira, 16 de dezembro'),
    ).toBeInTheDocument()
    expect(summary.getByText('09:00')).toBeInTheDocument()
    expect(summary.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('TP-AB12')).toHaveClass('select-all')
    expect(screen.getByText(/Guarde esta referência/)).toHaveTextContent(
      'Guarde esta referência. Não enviamos email nem SMS. Para alterar ou cancelar, ligue para a clínica.',
    )
    expect(
      screen.getByRole('link', { name: 'ligue para a clínica' }),
    ).toHaveAttribute('href', 'tel:000000000')
    expect(
      screen.getByText(
        'Esta clínica é fictícia: a consulta não vai acontecer.',
      ),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Voltar ao início' }),
    ).toHaveAttribute('href', '/')
    expect(screen.queryByText('Ana Exemplo')).not.toBeInTheDocument()
  })

  it('goes back to the times, not to the sent form, from the confirmation', async () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValue({ booking: booking({ busyIntervals: [nineTaken] }) })
    const { router, sentRequests } = await renderPage({
      path: '/marcar?servico=session&dia=2026-12-16',
      loader,
    })
    await userEvent.click(screen.getByRole('link', { name: '09:00' }))
    await screen.findByRole('heading', { name: 'Dados da marcação' })
    await fillDetails()
    await submit()
    await screen.findByRole('heading', { name: 'Consulta marcada' })

    await act(() => router.navigate(-1))

    expect(
      await screen.findByRole('heading', { name: 'Escolha a hora' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: '09:00' }),
    ).not.toBeInTheDocument()
    expect(sentRequests).toHaveLength(1)
  })

  it('keeps every choice and what was typed going back and forward', async () => {
    const { router } = await renderPage({ path: '/marcar' })
    await userEvent.click(
      screen.getByRole('link', { name: /Sessão de fisioterapia/ }),
    )
    await userEvent.click(
      await screen.findByRole('link', { name: /16 de dezembro/ }),
    )
    await userEvent.click(await screen.findByRole('link', { name: '09:00' }))
    await screen.findByRole('heading', { name: 'Dados da marcação' })
    await fillDetails()

    for (const title of [
      'Escolha a hora',
      'Escolha o dia',
      'Escolha o serviço',
    ]) {
      await act(() => router.navigate(-1))
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
    }
    for (const title of [
      'Escolha o dia',
      'Escolha a hora',
      'Dados da marcação',
    ]) {
      await act(() => router.navigate(1))
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
    }

    expect(router.state.location.search).toBe(
      '?servico=session&dia=2026-12-16&hora=09%3A00',
    )
    expect(nameInput()).toHaveValue('Ana Exemplo')
    expect(phoneInput()).toHaveValue('912345678')
  })

  it('brings the failure into view after a send with the Enter key', async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    let answer
    const action = () =>
      new Promise((resolve) => {
        answer = resolve
      })
    await renderPage({ action })
    await fillDetails()

    await userEvent.type(phoneInput(), '{Enter}')
    await act(async () => answer(refused('failed')))

    await expectAnnounced(genericFailure)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
    expect(scrollIntoView.mock.contexts[0]).toHaveTextContent(genericFailure)
    expect(phoneInput()).toHaveFocus()

    await userEvent.type(phoneInput(), '{Enter}')
    await act(async () => answer(refused('failed')))

    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(2))
  })

  it('focuses the failure and keeps what was typed through a retry', async () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce({ booking: booking() })
      .mockReturnValueOnce({ booking: null })
      .mockReturnValue({ booking: booking() })
    await renderPage({ loader, action: () => refused('slot_unavailable') })
    await fillDetails()

    await submit()

    await waitFor(() =>
      expect(
        screen.getByText(/Não foi possível carregar a marcação/),
      ).toHaveFocus(),
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar de novo' }),
    )

    const heading = await screen.findByRole('heading', {
      name: 'Dados da marcação',
    })
    await waitFor(() => expect(heading).toHaveFocus())
    expect(nameInput()).toHaveValue('Ana Exemplo')
    expect(phoneInput()).toHaveValue('912345678')
  })

  async function renderWhileSending() {
    let answer
    const action = () =>
      new Promise((resolve) => {
        answer = resolve
      })
    const page = await renderPage({
      initialEntries: ['/', detailsPath],
      action,
    })
    await fillDetails()
    await submit()

    return {
      ...page,
      answer: (result) => act(async () => answer(result)),
    }
  }

  it.each([
    ['a link out of the booking', '/'],
    ['the back button', -1],
  ])(
    'stays for the confirmation despite %s while sending',
    async (_case, destination) => {
      const { router, answer } = await renderWhileSending()

      await act(() => router.navigate(destination))

      expect(router.state.location.pathname).toBe('/marcar')
      expect(submitButton()).toHaveTextContent('A enviar')

      await answer(booked())

      expect(
        await screen.findByRole('heading', { name: 'Consulta marcada' }),
      ).toBeInTheDocument()
    },
  )

  it('stays even when leaving is tried before the page shows the send', async () => {
    let answer
    let openRouter
    const action = () => {
      openRouter.navigate('/')
      return new Promise((resolve) => {
        answer = resolve
      })
    }
    const { router } = await renderPage({
      initialEntries: ['/', detailsPath],
      action,
    })
    openRouter = router
    await fillDetails()

    await submit()
    await waitFor(() => expect(submitButton()).toHaveTextContent('A enviar'))
    await act(async () => answer(booked()))

    expect(
      await screen.findByRole('heading', { name: 'Consulta marcada' }),
    ).toBeInTheDocument()
  })

  it('lets the visitor leave once a send has failed', async () => {
    const { router, answer } = await renderWhileSending()
    await act(() => router.navigate('/'))
    await answer(refused('failed'))
    await expectAnnounced(genericFailure)

    await act(() => router.navigate('/'))

    expect(router.state.location.pathname).toBe('/')
  })
})
