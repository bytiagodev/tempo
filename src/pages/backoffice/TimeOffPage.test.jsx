import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'
import { addDaysToLisbonDay, lisbonDayOf } from '@/lib/time'
import {
  addTimeOffPath,
  createTimeOffAction,
  removeTimeOffPath,
} from '@/lib/timeOffAction'
import { createTimeOffLoader } from '@/lib/timeOffLoader'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'

const joana = { id: 'joana', full_name: 'Joana Sarmento', active: true }
const duarte = { id: 'duarte', full_name: 'Duarte Meireles', active: true }
const former = { id: 'former', full_name: 'Antiga Pessoa', active: false }

const today = lisbonDayOf(new Date())
const nextWeek = addDaysToLisbonDay(today, 7)

const holiday = {
  id: 'holiday',
  physiotherapist_id: null,
  starts_at: '2030-06-09T23:00:00+00:00',
  ends_at: '2030-06-10T23:00:00+00:00',
  reason: 'Feriado: Dia de Portugal',
}
const training = {
  id: 'training',
  physiotherapist_id: 'former',
  starts_at: '2030-06-11T13:30:00+00:00',
  ends_at: '2030-06-11T18:30:00+00:00',
  reason: 'Formação',
}

const affected = {
  outcome: 'affected',
  changedSinceWarning: false,
  appointments: [
    {
      id: 'appointment-1',
      starts_at: '2030-05-06T17:00:00+00:00',
      physiotherapist_id: 'duarte',
      patient_name: 'Ana Teste',
    },
  ],
}

beforeAll(async () => {
  await Promise.all([
    import('@/pages/backoffice/BackofficeLayout'),
    import('@/pages/backoffice/BackofficeAccessError'),
    import('@/pages/backoffice/TimeOffPage'),
  ])
}, 30000)

function openPage({
  role = 'rececao',
  timeOff = [holiday, training],
  addTimeOff = vi.fn(async () => ({ outcome: 'saved' })),
  removeTimeOff = vi.fn(async () => ({ outcome: 'removed' })),
  fetchTimeOff = vi.fn(async () => timeOff),
} = {}) {
  const router = createMemoryRouter(
    [
      createBackofficeRoutes(
        async () => ({
          status: 'staff',
          staff: { id: '1', fullName: 'Sónia', role },
        }),
        () => null,
        () => null,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        createTimeOffLoader(async () => [joana, duarte, former], fetchTimeOff),
      ),
      { path: addTimeOffPath, action: createTimeOffAction(addTimeOff) },
      { path: removeTimeOffPath, action: createTimeOffAction(removeTimeOff) },
    ],
    {
      dataStrategy: loadNeededRoutes,
      initialEntries: ['/gestao/ausencias'],
    },
  )
  render(<RouterProvider router={router} />)

  return { router, addTimeOff, removeTimeOff, fetchTimeOff }
}

const button = (name) => screen.getByRole('button', { name })
const press = (name) => userEvent.click(button(name))
const radio = (name) => screen.getByRole('radio', { name })
const day = (label) => screen.getByLabelText(label)
const setDay = (label, value) =>
  fireEvent.change(day(label), { target: { value } })
const list = () => screen.getByRole('region', { name: 'Marcadas' })

async function openForm(options) {
  const page = openPage(options)
  await userEvent.click(
    await screen.findByRole(
      'button',
      { name: 'Adicionar ausência' },
      { timeout: 20000 },
    ),
  )

  return page
}

const sentDetails = (addTimeOff, call = 0) => addTimeOff.mock.calls[call][0]

describe('the time off page', () => {
  it('lists what is coming with who is away and why', async () => {
    openPage()

    const rows = await screen.findAllByRole('listitem', {}, { timeout: 20000 })
    const absences = within(list()).getAllByRole('listitem')
    expect(rows.length).toBeGreaterThanOrEqual(2)
    expect(absences.map((item) => item.textContent)).toEqual([
      'Segunda-feira, 10 de junho de 2030Toda a clínica, Feriado: Dia de PortugalRemover',
      'Terça-feira, 11 de junho de 2030, das 14:30 às 19:30Antiga Pessoa, FormaçãoRemover',
    ])
  })

  it('says when nothing is coming', async () => {
    openPage({ timeOff: [] })

    expect(
      await screen.findByText(
        'Não há ausências marcadas.',
        {},
        { timeout: 20000 },
      ),
    ).toBeVisible()
  })

  it('offers the active physiotherapists and the clinic, each with its reasons', async () => {
    await openForm()

    expect(
      screen
        .getAllByRole('radio')
        .map((input) => input.closest('label').textContent),
    ).toEqual([
      'Joana Sarmento',
      'Duarte Meireles',
      'Toda a clínica',
      'O dia todo',
      'Entre duas horas',
    ])
    const reasons = () =>
      within(screen.getByRole('combobox', { name: 'Motivo' }))
        .getAllByRole('option')
        .map((option) => option.textContent)
    expect(reasons()).toEqual(['Férias', 'Formação', 'Outro'])

    await userEvent.click(radio('Toda a clínica'))

    expect(reasons()).toEqual(['Feriado', 'Férias da clínica', 'Outro'])
  })

  it('saves whole days, closes the form and loads the list again', async () => {
    const { addTimeOff, fetchTimeOff } = await openForm()

    await userEvent.click(radio('Duarte Meireles'))
    setDay('Primeiro dia', nextWeek)
    setDay('Último dia', addDaysToLisbonDay(nextWeek, 2))
    expect(
      screen.getByText('Vários dias contam como dias inteiros.'),
    ).toBeVisible()
    await press('Guardar ausência')

    expect(await screen.findByText('Ausência guardada.')).toBeVisible()
    expect(sentDetails(addTimeOff)).toEqual({
      timeOffId: expect.any(String),
      physiotherapistId: 'duarte',
      firstDay: nextWeek,
      lastDay: addDaysToLisbonDay(nextWeek, 2),
      startTime: null,
      endTime: null,
      reason: 'Férias',
      confirmedAppointmentIds: [],
    })
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(fetchTimeOff).toHaveBeenCalledTimes(2)
  })

  it('sends two times of one day', async () => {
    const { addTimeOff } = await openForm()

    setDay('Primeiro dia', nextWeek)
    await userEvent.click(radio('Entre duas horas'))
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Das' }),
      '14:30',
    )
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Às' }),
      '19:30',
    )
    await press('Guardar ausência')

    await screen.findByText('Ausência guardada.')
    expect(sentDetails(addTimeOff)).toMatchObject({
      firstDay: nextWeek,
      lastDay: nextWeek,
      startTime: '14:30',
      endTime: '19:30',
    })
  })

  it('refuses a wrong day before sending and puts the focus on it', async () => {
    const { addTimeOff } = await openForm()

    setDay('Primeiro dia', addDaysToLisbonDay(today, -1))
    await press('Guardar ausência')

    expect(
      screen.getByText('O primeiro dia não pode ser anterior a hoje.'),
    ).toBeVisible()
    expect(day('Primeiro dia')).toHaveFocus()
    expect(addTimeOff).not.toHaveBeenCalled()
  })

  it('warns about the appointments inside, then saves them as confirmed', async () => {
    const addTimeOff = vi
      .fn()
      .mockResolvedValueOnce(affected)
      .mockResolvedValue({ outcome: 'saved' })
    await openForm({ addTimeOff })

    await press('Guardar ausência')

    const warning = within(screen.getByRole('main')).getByRole('alert')
    await waitFor(() =>
      expect(warning).toHaveTextContent(
        '1 consulta marcada fica dentro deste período. Ainda nada foi guardado.',
      ),
    )
    expect(
      within(warning).getByRole('link', { name: /Ana Teste/ }),
    ).toHaveAttribute('href', expect.stringContaining('fisioterapeuta=duarte'))

    await press('Guardar mesmo assim')

    await screen.findByText('Ausência guardada.')
    expect(sentDetails(addTimeOff, 1)).toMatchObject({
      timeOffId: sentDetails(addTimeOff, 0).timeOffId,
      confirmedAppointmentIds: ['appointment-1'],
    })
  })

  it('forgets a warning once the form changes', async () => {
    const addTimeOff = vi.fn(async () => affected)
    await openForm({ addTimeOff })
    await press('Guardar ausência')
    await screen.findByRole('button', { name: 'Guardar mesmo assim' })

    await userEvent.click(radio('Toda a clínica'))
    await press('Guardar ausência')

    await waitFor(() => expect(addTimeOff).toHaveBeenCalledTimes(2))
    expect(sentDetails(addTimeOff, 1).confirmedAppointmentIds).toEqual([])
  })

  it('keeps the form and its id after a failure', async () => {
    const addTimeOff = vi.fn(async () => ({ outcome: 'failed' }))
    await openForm({ addTimeOff })

    await press('Guardar ausência')
    expect(await screen.findByText(/^Não foi possível guardar/)).toBeVisible()
    await press('Guardar ausência')

    await waitFor(() => expect(addTimeOff).toHaveBeenCalledTimes(2))
    expect(sentDetails(addTimeOff, 1).timeOffId).toBe(
      sentDetails(addTimeOff, 0).timeOffId,
    )
  })

  it('shows a refusal of the database', async () => {
    await openForm({
      addTimeOff: async () => ({ outcome: 'time_off_exists' }),
    })

    await press('Guardar ausência')

    expect(
      await screen.findByText(
        'Já há uma ausência para a mesma pessoa e o mesmo período. Nada foi guardado.',
      ),
    ).toBeVisible()
  })

  it('closes the form on cancel and returns the focus', async () => {
    await openForm()
    expect(screen.getByRole('heading', { name: 'Nova ausência' })).toHaveFocus()

    await press('Cancelar')

    expect(button('Adicionar ausência')).toHaveFocus()
  })

  it('asks before removing, then removes and loads the list again', async () => {
    const { removeTimeOff, fetchTimeOff } = openPage()
    await userEvent.click(
      await screen.findByRole(
        'button',
        { name: /^Remover a ausência: Toda a clínica/ },
        { timeout: 20000 },
      ),
    )

    const dialog = screen.getByRole('dialog', { name: 'Remover ausência?' })
    expect(dialog).toHaveTextContent('Toda a clínica, Feriado: Dia de Portugal')
    expect(removeTimeOff).not.toHaveBeenCalled()

    await press('Remover ausência')

    expect(await screen.findByText('Ausência removida.')).toBeVisible()
    expect(removeTimeOff).toHaveBeenCalledWith({ timeOffId: 'holiday' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fetchTimeOff).toHaveBeenCalledTimes(2)
  })

  it('keeps the confirmation open when removing fails', async () => {
    openPage({ removeTimeOff: async () => ({ outcome: 'failed' }) })
    await userEvent.click(
      await screen.findByRole(
        'button',
        { name: /^Remover a ausência: Toda a clínica/ },
        { timeout: 20000 },
      ),
    )

    await press('Remover ausência')

    expect(
      await screen.findByText('Não foi possível remover. Tente de novo.'),
    ).toBeVisible()
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('says when the list cannot be loaded', async () => {
    openPage({
      fetchTimeOff: async () => {
        throw new Error('offline')
      },
    })

    expect(
      await screen.findByText(
        'Não foi possível carregar as ausências.',
        {},
        { timeout: 20000 },
      ),
    ).toBeVisible()
  })
})
