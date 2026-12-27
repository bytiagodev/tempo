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
  appointmentStatusPath,
  createAppointmentStatusAction,
} from '@/lib/appointmentStatusAction'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'
import { AgendaPage } from '@/pages/backoffice/AgendaPage'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'

const now = new Date('2026-12-18T10:00:00Z')
const failedText = 'Não foi possível guardar a alteração. Tente de novo.'
const missingInDay = /A consulta pedida não está neste dia\./

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function showWideWindow() {
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

function row(id, personId, startTime, status, patientName) {
  const startsAt = `2026-12-18T${startTime}:00Z`
  const endsAt = new Date(
    new Date(startsAt).getTime() + 45 * 60000,
  ).toISOString()

  return appointmentRow(id, personId, startsAt, endsAt, status, patientName)
}

function createClinic() {
  const appointmentRows = [
    row('ended', 'joana', '09:00', 'confirmada', 'Maria Soares'),
    row('starting', 'duarte', '10:00', 'confirmada', 'Rui Matos'),
    row('later', 'joana', '15:00', 'confirmada', 'Ana Lima'),
    row('cancelled', 'duarte', '16:00', 'cancelada', 'Inês Rocha'),
  ]
  appointmentRows[0].patients.email = 'maria@example.com'
  appointmentRows[2].source = 'rececao'

  function weekdayHours(personId) {
    return [1, 2, 3, 4, 5].flatMap((weekday) =>
      hoursRows(personId).map((hours) => ({ ...hours, weekday })),
    )
  }

  return {
    setStatus(id, status) {
      const index = appointmentRows.findIndex((other) => other.id === id)
      appointmentRows[index] = { ...appointmentRows[index], status }
    },
    fetchRows: vi.fn(async (firstDay, lastDay = firstDay) => ({
      physiotherapistRows: [joana, duarte],
      workingHourRows:
        firstDay === lastDay
          ? [...hoursRows('joana'), ...hoursRows('duarte')]
          : [...weekdayHours('joana'), ...weekdayHours('duarte')],
      appointmentRows: appointmentRows.filter(
        ({ starts_at: startsAt }) =>
          startsAt.slice(0, 10) >= firstDay && startsAt.slice(0, 10) <= lastDay,
      ),
      timeOffRows: [],
    })),
  }
}

async function openAgenda(
  addresses = ['/gestao/agenda?dia=2026-12-18'],
  { clinic = createClinic(), changeStatus } = {},
) {
  const saveStatus = vi.fn(
    changeStatus ??
      (async ({ appointmentId, newStatus }) => {
        clinic.setStatus(appointmentId, newStatus)
        return 'changed'
      }),
  )
  const router = createMemoryRouter(
    [
      { path: '/gestao', Component: () => <h1>Painel</h1> },
      {
        path: '/gestao/agenda',
        Component: AgendaPage,
        loader: createAgendaLoader(clinic.fetchRows),
      },
      {
        path: appointmentStatusPath,
        action: createAppointmentStatusAction(saveStatus),
      },
    ],
    { initialEntries: addresses },
  )
  await act(async () => {
    render(<RouterProvider router={router} />)
  })

  return { router, clinic, saveStatus }
}

function openAt(appointmentId, options) {
  return openAgenda(
    ['/gestao', `/gestao/agenda?dia=2026-12-18&consulta=${appointmentId}`],
    options,
  )
}

function card(patientName) {
  return screen.getByRole('link', { name: new RegExp(patientName) })
}

function panel(name) {
  return screen.findByRole('dialog', { name })
}

function press(name) {
  return userEvent.click(screen.getByRole('button', { name }))
}

function address(router) {
  const { pathname, search } = router.state.location

  return pathname + search
}

function deferred() {
  let resolve
  const promise = new Promise((settle) => {
    resolve = settle
  })

  return { promise, resolve }
}

describe('opening and closing', () => {
  it('opens from a card named by its time, status, patient and service', async () => {
    const { router } = await openAgenda()

    expect(card('Maria Soares')).toHaveAccessibleName(
      /09:00.*09:45.*Por registar.*Maria Soares.*Sessão de fisioterapia.*Joana Sarmento/,
    )
    await userEvent.click(card('Maria Soares'))

    expect(await panel('Maria Soares')).toBeInTheDocument()
    await waitFor(() =>
      expect(address(router)).toBe(
        '/gestao/agenda?dia=2026-12-18&consulta=ended',
      ),
    )
  })

  it('opens from the keyboard and gives the focus back to the card on closing', async () => {
    const { router } = await openAgenda()

    card('Ana Lima').focus()
    await userEvent.keyboard('{Enter}')
    await panel('Ana Lima')
    await waitFor(() => expect(address(router)).toMatch('consulta=later'))
    await press('Fechar')

    expect(screen.queryByRole('dialog')).toBeNull()
    await waitFor(() =>
      expect(address(router)).toBe('/gestao/agenda?dia=2026-12-18'),
    )
    expect(card('Ana Lima')).toHaveFocus()
  })

  it('keeps the physiotherapist in the address', async () => {
    const { router } = await openAgenda([
      '/gestao/agenda?dia=2026-12-18&fisioterapeuta=duarte',
    ])

    await userEvent.click(card('Rui Matos'))
    await waitFor(() =>
      expect(address(router)).toBe(
        '/gestao/agenda?dia=2026-12-18&fisioterapeuta=duarte&consulta=starting',
      ),
    )
    await press('Fechar')
    await waitFor(() =>
      expect(address(router)).toBe(
        '/gestao/agenda?dia=2026-12-18&fisioterapeuta=duarte',
      ),
    )
  })

  it('closes with the back button and opens again with forward', async () => {
    const { router } = await openAgenda()

    await userEvent.click(card('Ana Lima'))
    await waitFor(() => expect(address(router)).toMatch('consulta=later'))
    await act(() => router.navigate(-1))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(card('Ana Lima')).toHaveFocus()

    await act(() => router.navigate(1))
    expect(await panel('Ana Lima')).toBeInTheDocument()
  })

  it('does not open again with the back button after closing', async () => {
    const { router } = await openAgenda(['/gestao', '/gestao/agenda'])

    await userEvent.click(card('Ana Lima'))
    await waitFor(() => expect(address(router)).toMatch('consulta=later'))
    await press('Fechar')
    await waitFor(() => expect(address(router)).toBe('/gestao/agenda'))
    await act(() => router.navigate(-1))

    expect(address(router)).toBe('/gestao')
  })

  it('opens from the address, closes into the day and then goes back to where it came from', async () => {
    const { router } = await openAt('later')

    expect(await panel('Ana Lima')).toBeInTheDocument()
    await press('Fechar')
    await waitFor(() =>
      expect(address(router)).toBe('/gestao/agenda?dia=2026-12-18'),
    )
    expect(card('Ana Lima')).toHaveFocus()

    await act(() => router.navigate(-1))
    expect(address(router)).toBe('/gestao')
  })

  it('goes back only once when "Fechar" is pressed twice in a row', async () => {
    const { router } = await openAgenda(['/gestao', '/gestao/agenda'])

    await userEvent.click(card('Ana Lima'))
    await waitFor(() => expect(address(router)).toMatch('consulta=later'))
    const close = screen.getByRole('button', { name: 'Fechar' })
    await act(async () => {
      close.click()
      close.click()
    })

    await waitFor(() => expect(address(router)).toBe('/gestao/agenda'))
  })

  it('opens an appointment of someone the address leaves out', async () => {
    await openAgenda([
      '/gestao/agenda?dia=2026-12-18&fisioterapeuta=duarte&consulta=later',
    ])

    expect(await panel('Ana Lima')).toBeInTheDocument()
  })

  it('opens from the week and stays in it', async () => {
    showWideWindow()
    const { router } = await openAgenda([
      '/gestao/agenda?dia=2026-12-16&vista=semana',
    ])

    expect(card('Ana Lima')).toHaveAccessibleName(/Sessão de fisioterapia/)
    await userEvent.click(card('Ana Lima'))

    expect(await panel('Ana Lima')).toHaveTextContent(
      'sexta-feira, 18 de dezembro',
    )
    await waitFor(() =>
      expect(address(router)).toBe(
        '/gestao/agenda?dia=2026-12-16&vista=semana&consulta=later',
      ),
    )
  })
})

describe('an address without a usable appointment', () => {
  it.each([
    ['unknown', '00000000-0000-4000-8000-000000000999'],
    ['malformed', '%27%20or%201%3D1'],
  ])('says so for an %s one and still shows the day', async (_, id) => {
    await openAt(id)

    expect(screen.getByText(missingInDay)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(card('Maria Soares')).toBeInTheDocument()
  })

  it('says so for an appointment of another day, until the day changes', async () => {
    const { router } = await openAgenda([
      '/gestao/agenda?dia=2026-12-17&consulta=later',
    ])

    expect(screen.getByText(missingInDay)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Dia seguinte' }))

    await waitFor(() =>
      expect(address(router)).toBe('/gestao/agenda?dia=2026-12-18'),
    )
    expect(screen.queryByText(missingInDay)).toBeNull()
  })

  it('says so for an appointment of another week', async () => {
    showWideWindow()
    await openAgenda([
      '/gestao/agenda?dia=2026-12-08&vista=semana&consulta=later',
    ])

    expect(
      screen.getByText(/A consulta pedida não está nesta semana\./),
    ).toBeInTheDocument()
  })

  it('is the plain day for an empty one', async () => {
    await openAt('')

    expect(screen.queryByText(missingInDay)).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('says only that loading failed when the agenda did not load', async () => {
    const clinic = createClinic()
    clinic.fetchRows.mockRejectedValue(new Error('network'))
    await openAt('later', { clinic })

    expect(
      screen.getByText('Não foi possível carregar a agenda.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(missingInDay)).toBeNull()
  })
})

describe('what the panel shows', () => {
  it('has the contacts, service, time, person, status, reference and source', async () => {
    await openAt('ended')
    const dialog = within(await panel('Maria Soares'))

    expect(dialog.getByText('sexta-feira, 18 de dezembro')).toBeInTheDocument()
    expect(dialog.getByText('09:00–09:45')).toBeInTheDocument()
    expect(dialog.getByText('Por registar')).toBeInTheDocument()
    expect(dialog.getByRole('link', { name: '910 000 001' })).toHaveAttribute(
      'href',
      'tel:+351910000001',
    )
    expect(
      dialog.getByRole('link', { name: 'maria@example.com' }),
    ).toHaveAttribute('href', 'mailto:maria@example.com')
    expect(dialog.getAllByRole('term').map((term) => term.textContent)).toEqual(
      [
        'Telemóvel',
        'Email',
        'Serviço',
        'Fisioterapeuta',
        'Marcação',
        'Referência',
      ],
    )
    expect(
      dialog.getAllByRole('definition').map((value) => value.textContent),
    ).toEqual([
      '910 000 001',
      'maria@example.com',
      'Sessão de fisioterapia',
      'Joana Sarmento',
      'Online',
      'TP-4K7Q',
    ])
  })

  it('leaves the email out when there is none and says a booking made at reception', async () => {
    await openAt('later')
    const dialog = within(await panel('Ana Lima'))

    expect(dialog.queryByText('Email')).toBeNull()
    expect(dialog.getByText('Na receção')).toBeInTheDocument()
  })

  it('links to the record of the patient', async () => {
    await openAt('ended')
    const dialog = within(await panel('Maria Soares'))

    expect(
      dialog.getByRole('link', { name: 'Ver ficha do paciente' }),
    ).toHaveAttribute('href', '/gestao/pacientes/patient-ended')
  })
})

describe('the actions', () => {
  function actionNames() {
    return within(screen.getByRole('group', { name: 'Estado da consulta' }))
      .queryAllByRole('button')
      .map((button) => button.textContent)
  }

  it('are none before the start, saying from when', async () => {
    await openAt('later')
    await panel('Ana Lima')

    expect(actionNames()).toEqual([])
    expect(
      screen.getByText('Pode registar a consulta a partir das 15:00.'),
    ).toBeInTheDocument()
  })

  it('are done and missed exactly from the start', async () => {
    await openAt('starting')
    await panel('Rui Matos')

    expect(actionNames()).toEqual(['Concluída', 'Faltou'])
  })

  it('appear while the panel stays open, when the start time comes', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(new Date('2026-12-18T14:59:50Z'))
    await openAt('later')
    await panel('Ana Lima')
    expect(actionNames()).toEqual([])

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15000)
    })

    expect(actionNames()).toEqual(['Concluída', 'Faltou'])
  })

  it('are only the undo for a cancelled appointment, and nothing cancels', async () => {
    await openAt('cancelled')
    await panel('Inês Rocha')

    expect(actionNames()).toEqual(['Repor como confirmada'])
    expect(screen.queryByRole('button', { name: /Cancelar/ })).toBeNull()
  })
})

describe('changing the status', () => {
  it.each([
    ['Concluída', 'concluida', 'Consulta registada como concluída.'],
    ['Faltou', 'faltou', 'Consulta registada como falta.'],
  ])(
    'to %s shows it in the panel and the agenda, announces it and can be undone',
    async (label, newStatus, announcement) => {
      const { saveStatus } = await openAt('ended')
      const dialog = within(await panel('Maria Soares'))

      await press(label)

      expect(await dialog.findByText(announcement)).toHaveAttribute(
        'role',
        'status',
      )
      expect(dialog.getByText(label)).toBeInTheDocument()
      expect(saveStatus).toHaveBeenCalledWith({
        appointmentId: 'ended',
        expectedStatus: 'confirmada',
        newStatus,
      })
      expect(
        screen.getByRole('group', { name: 'Estado da consulta' }),
      ).toHaveFocus()

      await press('Repor como confirmada')

      expect(
        await dialog.findByText('Consulta reposta como confirmada.'),
      ).toBeInTheDocument()
      expect(dialog.getByText('Por registar')).toBeInTheDocument()
      expect(saveStatus).toHaveBeenLastCalledWith({
        appointmentId: 'ended',
        expectedStatus: newStatus,
        newStatus: 'confirmada',
      })
    },
  )

  it('shows in the agenda behind it', async () => {
    await openAt('ended')
    await panel('Maria Soares')

    await press('Faltou')
    await screen.findByText('Consulta registada como falta.')
    await press('Fechar')

    expect(card('Maria Soares')).toHaveAccessibleName(/Faltou/)
  })

  it('sends one change however often the button is pressed, and waits for it', async () => {
    const saving = deferred()
    const { saveStatus } = await openAt('ended', {
      changeStatus: () => saving.promise,
    })
    await panel('Maria Soares')
    const done = screen.getByRole('button', { name: 'Concluída' })
    const missed = screen.getByRole('button', { name: 'Faltou' })

    await act(async () => {
      done.click()
      done.click()
      missed.click()
    })
    expect(done).toHaveTextContent('A guardar')
    expect(missed).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(missed)
    expect(screen.queryByText(/Consulta registada/)).toBeNull()
    await act(async () => saving.resolve('changed'))

    expect(saveStatus).toHaveBeenCalledTimes(1)
  })

  it('forgets the message when the panel is opened again', async () => {
    await openAt('ended')
    await panel('Maria Soares')
    await press('Concluída')
    await screen.findByText('Consulta registada como concluída.')
    await press('Fechar')

    await userEvent.click(card('Maria Soares'))
    await panel('Maria Soares')

    expect(screen.queryByText('Consulta registada como concluída.')).toBeNull()
  })
})

describe('moving and cancelling', () => {
  const queryButton = (name) => screen.queryByRole('button', { name })
  const queryMove = () => screen.queryByRole('link', { name: 'Remarcar' })

  async function askToCancel(patientName) {
    await press('Cancelar consulta')

    return within(await panel('Cancelar consulta?')).getByText(patientName)
  }

  it('offers both before the start', async () => {
    await openAt('later')
    await panel('Ana Lima')

    expect(queryMove()).toHaveAttribute(
      'href',
      '/gestao/agenda/remarcar?consulta=later&dia=2026-12-18',
    )
    expect(queryButton('Cancelar consulta')).toBeInTheDocument()
  })

  it('offers only cancelling once it has started', async () => {
    await openAt('ended')
    await panel('Maria Soares')

    expect(queryMove()).toBeNull()
    expect(queryButton('Cancelar consulta')).toBeInTheDocument()
  })

  it('offers neither for a cancelled appointment', async () => {
    await openAt('cancelled')
    await panel('Inês Rocha')

    expect(queryMove()).toBeNull()
    expect(queryButton('Cancelar consulta')).toBeNull()
  })

  it('asks first, with the patient, the day, the time and the phone', async () => {
    const { saveStatus } = await openAt('later')
    await panel('Ana Lima')

    await askToCancel('Ana Lima')
    const confirmation = await panel('Cancelar consulta?')

    expect(confirmation).toHaveTextContent(
      'sexta-feira, 18 de dezembro, às 15:00',
    )
    expect(confirmation).toHaveTextContent(
      'A Tempo não avisa o paciente do cancelamento.',
    )
    expect(
      within(confirmation).getByRole('link', { name: '910 000 001' }),
    ).toHaveAttribute('href', 'tel:+351910000001')

    await userEvent.click(
      within(confirmation).getByRole('button', { name: 'Fechar' }),
    )
    expect(saveStatus).not.toHaveBeenCalled()
    expect(await panel('Ana Lima')).toBeInTheDocument()
  })

  it('cancels once, shows it cancelled and offers the undo', async () => {
    const { saveStatus } = await openAt('later')
    await panel('Ana Lima')
    await askToCancel('Ana Lima')
    const confirm = within(await panel('Cancelar consulta?')).getByRole(
      'button',
      { name: 'Cancelar consulta' },
    )

    await act(async () => {
      confirm.click()
      confirm.click()
    })

    const dialog = within(await panel('Ana Lima'))
    expect(await dialog.findByText('Consulta cancelada.')).toBeInTheDocument()
    expect(dialog.getByText('Cancelada')).toBeInTheDocument()
    expect(
      screen.queryByRole('dialog', { name: 'Cancelar consulta?' }),
    ).toBeNull()
    expect(saveStatus).toHaveBeenCalledOnce()
    expect(saveStatus).toHaveBeenCalledWith({
      appointmentId: 'later',
      expectedStatus: 'confirmada',
      newStatus: 'cancelada',
    })

    await press('Repor como confirmada')
    expect(
      await dialog.findByText('Consulta reposta como confirmada.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('dialog', { name: 'Cancelar consulta?' }),
    ).toBeNull()
  })

  it('keeps the confirmation open and says it when cancelling fails', async () => {
    await openAt('later', { changeStatus: async () => 'failed' })
    await panel('Ana Lima')
    await askToCancel('Ana Lima')
    const confirmation = await panel('Cancelar consulta?')

    await userEvent.click(
      within(confirmation).getByRole('button', { name: 'Cancelar consulta' }),
    )

    expect(
      await within(confirmation).findByText(failedText),
    ).toBeInTheDocument()
    expect(screen.getAllByText(failedText)).toHaveLength(1)
    expect(screen.queryByText('Consulta cancelada.')).toBeNull()
  })
})

describe('when a change is not made', () => {
  it('says a failure as an alert, keeps the status and allows another try', async () => {
    const changeStatus = vi
      .fn()
      .mockResolvedValueOnce('failed')
      .mockResolvedValue('changed')
    await openAt('ended', { changeStatus })
    const dialog = within(await panel('Maria Soares'))

    await press('Concluída')

    expect(await dialog.findByText(failedText)).toBeInTheDocument()
    expect(dialog.getByRole('alert')).toHaveTextContent(failedText)
    expect(dialog.getByText('Por registar')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Concluída' })).toHaveFocus()

    await press('Concluída')
    expect(
      await dialog.findByText('Consulta registada como concluída.'),
    ).toBeInTheDocument()
    expect(dialog.queryByText(failedText)).toBeNull()
  })

  it('shows the current status when someone else changed it first', async () => {
    const clinic = createClinic()
    await openAt('ended', {
      clinic,
      changeStatus: async () => {
        clinic.setStatus('ended', 'cancelada')
        return 'status_changed'
      },
    })
    const dialog = within(await panel('Maria Soares'))

    await press('Concluída')

    expect(
      await dialog.findByText(/já tinha sido alterado.*estado atual/),
    ).toBeInTheDocument()
    expect(dialog.getByText('Cancelada')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Repor como confirmada' }),
    ).toBeInTheDocument()
  })

  it('says the time of a cancelled appointment is taken and keeps it cancelled', async () => {
    await openAt('cancelled', {
      changeStatus: async () => 'slot_unavailable',
    })
    const dialog = within(await panel('Inês Rocha'))

    await press('Repor como confirmada')

    expect(
      await dialog.findByText(/Esta hora já não está livre/),
    ).toBeInTheDocument()
    expect(dialog.getByText('Cancelada')).toBeInTheDocument()
  })

  it('says it on the page, naming the appointment, when the panel was closed meanwhile', async () => {
    const saving = deferred()
    await openAt('ended', { changeStatus: () => saving.promise })
    await panel('Maria Soares')

    await press('Concluída')
    await press('Fechar')
    await act(async () => saving.resolve('failed'))

    expect(await screen.findByText(failedText)).toBeInTheDocument()
    expect(screen.getByText('Maria Soares, 09:00–09:45')).toBeInTheDocument()

    await userEvent.click(card('Ana Lima'))
    await panel('Ana Lima')
    expect(screen.queryByText(failedText)).toBeNull()
  })
})

describe('behind the access check', () => {
  const staff = { id: '1', fullName: 'Rita', role: 'rececao' }

  it('a lost connection keeps the panel and says the change was not saved', async () => {
    let isOnline = true
    const clinic = createClinic()
    const readStaffSession = vi.fn(async () => {
      if (!isOnline) throw new Error('network')
      return { status: 'staff', staff }
    })
    const router = createMemoryRouter(
      [
        createBackofficeRoutes(
          readStaffSession,
          () => null,
          createAgendaLoader(clinic.fetchRows),
        ),
        {
          path: appointmentStatusPath,
          action: createAppointmentStatusAction(async () => 'failed'),
        },
      ],
      {
        dataStrategy: loadNeededRoutes,
        initialEntries: ['/gestao/agenda?dia=2026-12-18&consulta=ended'],
      },
    )
    render(<RouterProvider router={router} />)
    const dialog = within(
      await screen.findByRole(
        'dialog',
        { name: 'Maria Soares' },
        { timeout: 20000 },
      ),
    )
    const checksBefore = readStaffSession.mock.calls.length

    isOnline = false
    await press('Concluída')

    expect(await dialog.findByText(failedText)).toBeInTheDocument()
    expect(readStaffSession).toHaveBeenCalledTimes(checksBefore)
  }, 30000)
})
