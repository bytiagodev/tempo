import { act, render, screen, waitFor, within } from '@testing-library/react'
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
const joana = { id: 'joana', full_name: 'Joana Sarmento' }
const duarte = { id: 'duarte', full_name: 'Duarte Meireles' }

const whoTitle = 'Com quem quer marcar?'
const formerPersonMessage =
  'Já não é possível marcar com essa pessoa. Escolha outra opção.'
const takenTimeMessage = 'Esta hora já não está livre. Escolha outra.'
const fullDayMessage = 'Já não há horas livres nesse dia. Escolha outro.'

function interval({ id }, dayOfMonth, startTime, endTime) {
  return {
    physiotherapist_id: id,
    starts_at: `2026-12-${dayOfMonth}T${startTime}:00+00:00`,
    ends_at: `2026-12-${dayOfMonth}T${endTime}:00+00:00`,
  }
}

function booking(overrides) {
  return {
    now: new Date('2026-12-14T08:00:00Z'),
    services: [service],
    physiotherapists: [joana, duarte],
    openIntervals: [
      interval(joana, 15, '09:00', '10:15'),
      interval(joana, 16, '09:00', '10:15'),
      interval(duarte, 16, '09:30', '10:45'),
    ],
    busyIntervals: [],
    ...overrides,
  }
}

function booked(request) {
  return {
    ...request,
    outcome: 'booked',
    reference: 'TP-AB12',
    physiotherapistName: duarte.full_name,
  }
}

function refuse(outcome) {
  return (request) => ({ ...request, outcome })
}

function loadInTurn(...bookings) {
  const loader = vi.fn()
  for (const loaded of bookings.slice(0, -1)) {
    loader.mockReturnValueOnce({ booking: loaded })
  }
  return loader.mockReturnValue({ booking: bookings.at(-1) })
}

async function renderPage(
  path,
  { loader = loadInTurn(booking()), answer = booked } = {},
) {
  const sentRequests = []
  const router = createMemoryRouter(
    [
      {
        path: '/marcar',
        Component: BookingPage,
        loader,
        shouldRevalidate: shouldReloadBooking,
        action: async ({ request }) => {
          const sentRequest = await request.json()
          sentRequests.push(sentRequest)
          return answer(sentRequest)
        },
      },
      { path: '/marcar/confirmada', Component: BookingConfirmationPage },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
  return { router, sentRequests }
}

function address(choices) {
  return `/marcar?${new URLSearchParams({ servico: 'session', ...choices })}`
}

function detailsAddress(fisioterapeuta) {
  return address({ fisioterapeuta, dia: '2026-12-16', hora: '09:30' })
}

function stepHeading() {
  return screen.getByRole('heading', { level: 2 })
}

async function findStep(name) {
  const heading = await screen.findByRole('heading', { level: 2, name })
  await waitFor(() => expect(heading).toHaveFocus())
  return heading
}

function follow(name) {
  return userEvent.click(screen.getByRole('link', { name }))
}

function summary() {
  return within(screen.getByRole('region', { name: 'As suas escolhas' }))
}

function timeNames() {
  return screen
    .getAllByRole('link', { name: /^\d{2}:\d{2}$/ })
    .map((link) => link.textContent)
}

async function fillAndSend() {
  await userEvent.type(
    screen.getByRole('textbox', { name: 'Nome de quem vem à consulta' }),
    'Ana Exemplo',
  )
  await userEvent.type(
    screen.getByRole('textbox', { name: 'Telemóvel de contacto' }),
    '912345678',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Marcar consulta' }))
}

function expectTypedDetails() {
  expect(
    screen.getByRole('textbox', { name: 'Nome de quem vem à consulta' }),
  ).toHaveValue('Ana Exemplo')
  expect(
    screen.getByRole('textbox', { name: 'Telemóvel de contacto' }),
  ).toHaveValue('912345678')
}

describe('choosing the physiotherapist', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('comes right after the service and takes the focus', async () => {
    await renderPage('/marcar')
    expect(stepHeading()).toHaveAccessibleDescription('Passo 1 de 5')

    await follow(/Sessão de fisioterapia/)

    expect(await findStep(whoTitle)).toHaveAccessibleDescription('Passo 2 de 5')
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('offers no preference first, then each one in the order given', async () => {
    await renderPage(address())

    const choices = within(screen.getByRole('list')).getAllByRole('link')

    expect(choices.map((choice) => choice.textContent)).toEqual([
      'Sem preferênciaMostra as horas livres de todos.',
      'Joana Sarmento',
      'Duarte Meireles',
    ])
    expect(choices.map((choice) => choice.getAttribute('href'))).toEqual([
      '/marcar?servico=session&fisioterapeuta=qualquer',
      '/marcar?servico=session&fisioterapeuta=joana',
      '/marcar?servico=session&fisioterapeuta=duarte',
    ])
  })

  it.each([
    ['joana', ['09:00', '09:30']],
    ['duarte', ['09:30', '10:00']],
    ['qualquer', ['09:00', '09:30', '10:00']],
  ])('shows the free times of %s', async (fisioterapeuta, times) => {
    await renderPage(address({ fisioterapeuta, dia: '2026-12-16' }))

    expect(timeNames()).toEqual(times)
    expect(stepHeading()).toHaveAccessibleDescription('Passo 4 de 5')
  })

  it('carries the choice from step to step, back and forward', async () => {
    const { router } = await renderPage(address())

    await follow('Duarte Meireles')
    await findStep('Escolha o dia')
    await follow(/16 de dezembro/)
    await findStep('Escolha a hora')
    await follow('10:00')
    expect(await findStep('Dados da marcação')).toHaveAccessibleDescription(
      'Passo 5 de 5',
    )
    expect(router.state.location.search).toBe(
      '?servico=session&fisioterapeuta=duarte&dia=2026-12-16&hora=10%3A00',
    )

    await act(() => router.navigate(-3))
    await findStep(whoTitle)
    await act(() => router.navigate(3))
    await findStep('Dados da marcação')
    expect(summary().getByText('Duarte Meireles')).toBeInTheDocument()
  })

  it.each([
    ['duarte', 'Duarte Meireles'],
    ['qualquer', 'Sem preferência'],
  ])('summarises the choice of %s, with ways back', async (choice, name) => {
    await renderPage(detailsAddress(choice))

    expect(summary().getByText('Fisioterapeuta')).toBeInTheDocument()
    expect(summary().getByText(name)).toBeInTheDocument()
    expect(
      summary().getByRole('link', {
        name: 'Alterar a escolha de fisioterapeuta',
      }),
    ).toHaveAttribute(
      'href',
      '/marcar?servico=session&dia=2026-12-16&hora=09%3A30',
    )
    expect(
      summary().getByRole('link', { name: 'Alterar o dia' }),
    ).toHaveAttribute(
      'href',
      `/marcar?servico=session&fisioterapeuta=${choice}`,
    )
    expect(
      summary().getByRole('link', { name: 'Alterar a hora' }),
    ).toHaveAttribute(
      'href',
      `/marcar?servico=session&fisioterapeuta=${choice}&dia=2026-12-16`,
    )
  })

  it('keeps the day and the time when they are free with the new choice', async () => {
    await renderPage(detailsAddress('joana'))

    await follow('Alterar a escolha de fisioterapeuta')
    await findStep(whoTitle)
    await follow('Duarte Meireles')

    await findStep('Dados da marcação')
    expect(summary().getByText('Duarte Meireles')).toBeInTheDocument()
    expect(summary().getByText('09:30')).toBeInTheDocument()
  })

  it.each([
    ['the time', '2026-12-16', 'Escolha a hora', takenTimeMessage],
    ['the day', '2026-12-15', 'Escolha o dia', fullDayMessage],
  ])(
    'asks again for %s when the new choice does not have it free',
    async (_case, dia, title, message) => {
      await renderPage(address({ fisioterapeuta: 'joana', dia, hora: '09:00' }))

      await follow('Alterar a escolha de fisioterapeuta')
      await findStep(whoTitle)
      await follow('Duarte Meireles')

      expect(await findStep(title)).toHaveAccessibleDescription(
        new RegExp(message),
      )
    },
  )

  it('asks who first when a link has only the day and the time', async () => {
    await renderPage(address({ dia: '2026-12-16', hora: '09:30' }))

    expect(stepHeading()).toHaveAccessibleDescription('Passo 2 de 5')

    await follow(/Sem preferência/)

    await findStep('Dados da marcação')
  })

  it('says so when the one in the link is unknown or gone', async () => {
    await renderPage(detailsAddress('former'))

    expect(stepHeading()).toHaveTextContent(whoTitle)
    expect(stepHeading()).toHaveAccessibleDescription(
      `Passo 2 de 5 ${formerPersonMessage}`,
    )
    expect(stepHeading()).toHaveFocus()

    await follow('Joana Sarmento')

    expect(await findStep('Dados da marcação')).toHaveAccessibleDescription(
      'Passo 5 de 5',
    )
  })

  it.each(['joana', 'qualquer'])('sends the choice of %s', async (choice) => {
    const { sentRequests } = await renderPage(detailsAddress(choice))

    await fillAndSend()

    await screen.findByRole('heading', { name: 'Consulta marcada' })
    expect(sentRequests).toEqual([
      {
        fullName: 'Ana Exemplo',
        phone: '912345678',
        honeypot: '',
        service,
        physiotherapistId: choice,
        appointmentStart: '2026-12-16T09:30:00.000Z',
      },
    ])
  })

  it('confirms with the name that came back, even with no preference', async () => {
    await renderPage(detailsAddress('qualquer'))

    await fillAndSend()

    await screen.findByRole('heading', { name: 'Consulta marcada' })
    const appointment = within(
      screen.getByRole('region', { name: 'A sua consulta' }),
    )
    expect(appointment.getByText('Fisioterapeuta')).toBeInTheDocument()
    expect(appointment.getByText('Duarte Meireles')).toBeInTheDocument()
    expect(screen.queryByText('Sem preferência')).not.toBeInTheDocument()
  })

  it('asks who again when the chosen one is gone, keeping what was typed', async () => {
    await renderPage(detailsAddress('duarte'), {
      loader: loadInTurn(
        booking(),
        booking({
          physiotherapists: [joana, { id: 'rui', full_name: 'Rui Exemplo' }],
        }),
      ),
      answer: refuse('physiotherapist_unavailable'),
    })

    await fillAndSend()

    expect(await findStep(whoTitle)).toHaveAccessibleDescription(
      `Passo 2 de 5 ${formerPersonMessage}`,
    )

    await follow('Joana Sarmento')

    await findStep('Dados da marcação')
    expect(summary().getByText('09:30')).toBeInTheDocument()
    expectTypedDetails()
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
  })

  it('links back to the step when only the server says one is gone', async () => {
    await renderPage(detailsAddress('duarte'), {
      answer: refuse('physiotherapist_unavailable'),
    })

    await fillAndSend()

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(formerPersonMessage),
    )
    expectTypedDetails()

    await follow('Ver opções')
    await findStep(whoTitle)
    await follow('Joana Sarmento')
    await findStep('Dados da marcação')
    expectTypedDetails()
  })

  it('offers the other days when only one physiotherapist is left', async () => {
    await renderPage(detailsAddress('duarte'), {
      loader: loadInTurn(booking(), booking({ physiotherapists: [joana] })),
      answer: refuse('physiotherapist_unavailable'),
    })

    await fillAndSend()

    expect(await findStep('Escolha o dia')).toHaveAccessibleDescription(
      'Passo 2 de 4 Já não é possível marcar com a pessoa que escolheu. Escolha um dos dias livres.',
    )
    await follow(/16 de dezembro/)
    await findStep('Escolha a hora')
    await follow('09:30')
    expect(await findStep('Dados da marcação')).toHaveAccessibleDescription(
      'Passo 4 de 4',
    )
    expectTypedDetails()
  })

  it('asks for another time when the named one was just taken', async () => {
    await renderPage(detailsAddress('duarte'), {
      loader: loadInTurn(
        booking(),
        booking({ busyIntervals: [interval(duarte, 16, '09:30', '10:00')] }),
      ),
      answer: refuse('slot_unavailable'),
    })

    await fillAndSend()

    expect(await findStep('Escolha a hora')).toHaveAccessibleDescription(
      `Passo 4 de 5 ${takenTimeMessage}`,
    )
    expect(timeNames()).toEqual(['10:00'])

    await follow('10:00')

    await findStep('Dados da marcação')
    expectTypedDetails()
  })

  it('keeps the choice in the link to the other free times', async () => {
    await renderPage(detailsAddress('duarte'), {
      answer: refuse('slot_unavailable'),
    })

    await fillAndSend()

    expect(
      await screen.findByRole('link', { name: 'Ver horas livres' }),
    ).toHaveAttribute(
      'href',
      '/marcar?servico=session&fisioterapeuta=duarte&dia=2026-12-16',
    )
  })

  it('forgets a failure once the choice of physiotherapist changes', async () => {
    await renderPage(detailsAddress('duarte'), { answer: refuse('failed') })
    await fillAndSend()
    await waitFor(() =>
      expect(screen.getByRole('alert')).not.toBeEmptyDOMElement(),
    )

    await follow('Alterar a escolha de fisioterapeuta')
    await findStep(whoTitle)
    await follow('Joana Sarmento')

    await findStep('Dados da marcação')
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
  })
})

describe('booking in a clinic with one physiotherapist', () => {
  const onlyJoana = {
    loader: loadInTurn(booking({ physiotherapists: [joana] })),
  }

  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  it('has no such step and no such line in the summary', async () => {
    await renderPage('/marcar', onlyJoana)
    expect(stepHeading()).toHaveAccessibleDescription('Passo 1 de 4')

    await follow(/Sessão de fisioterapia/)

    expect(await findStep('Escolha o dia')).toHaveAccessibleDescription(
      'Passo 2 de 4',
    )
    expect(screen.queryByText('Fisioterapeuta')).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /16 de dezembro/ }),
    ).toHaveAttribute('href', '/marcar?servico=session&dia=2026-12-16')
  })

  it('books with that one, also from a link with no preference', async () => {
    const { sentRequests } = await renderPage(
      detailsAddress('qualquer'),
      onlyJoana,
    )
    expect(stepHeading()).toHaveAccessibleDescription('Passo 4 de 4')
    expect(screen.queryByText('Fisioterapeuta')).not.toBeInTheDocument()

    await fillAndSend()

    await screen.findByRole('heading', { name: 'Consulta marcada' })
    expect(sentRequests[0].physiotherapistId).toBe('joana')
  })
})
