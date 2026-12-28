import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'
import {
  createWorkingHoursSaveAction,
  workingHoursSavePath,
} from '@/lib/workingHoursAction'
import { createWorkingHoursLoader } from '@/lib/workingHoursLoader'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'

const joana = { id: 'joana', full_name: 'Joana Sarmento' }
const duarte = { id: 'duarte', full_name: 'Duarte Meireles' }

const row = (weekday, start, end) => ({
  weekday,
  starts_at: `${start}:00`,
  ends_at: `${end}:00`,
})
const sent = (weekday, start, end) => ({
  weekday,
  starts_at: start,
  ends_at: end,
})

const joanaRows = [row(1, '09:00', '13:00'), row(1, '14:30', '19:30')]
const duarteRows = [row(2, '10:00', '12:00')]
const joanaSent = [sent(1, '09:00', '13:00'), sent(1, '14:30', '19:30')]

const affected = {
  outcome: 'affected',
  changedSinceWarning: false,
  appointments: [
    {
      id: 'appointment-1',
      starts_at: '2030-05-06T17:00:00+00:00',
      patient_name: 'Ana Teste',
    },
  ],
}

beforeAll(async () => {
  await Promise.all([
    import('@/pages/backoffice/BackofficeLayout'),
    import('@/pages/backoffice/BackofficeAccessError'),
    import('@/pages/backoffice/WorkingHoursPage'),
  ])
}, 30000)

function openPage({
  path = '/gestao/horario',
  physiotherapists = [joana, duarte],
  saveWorkingHours = vi.fn(async () => ({ outcome: 'saved' })),
  fetchWorkingHours = vi.fn(async (id) =>
    id === 'duarte' ? duarteRows : joanaRows,
  ),
} = {}) {
  const router = createMemoryRouter(
    [
      createBackofficeRoutes(
        async () => ({
          status: 'staff',
          staff: { id: '1', fullName: 'Joana', role: 'admin' },
        }),
        () => null,
        () => null,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        createWorkingHoursLoader(
          async () => physiotherapists,
          fetchWorkingHours,
        ),
      ),
      {
        path: workingHoursSavePath,
        action: createWorkingHoursSaveAction(saveWorkingHours),
      },
    ],
    { dataStrategy: loadNeededRoutes, initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)

  return { router, saveWorkingHours, fetchWorkingHours }
}

const findDay = async (name) =>
  within(await screen.findByRole('listitem', { name }, { timeout: 20000 }))
const select = (name) => screen.getByRole('combobox', { name })
const button = (name) => screen.getByRole('button', { name })
const press = (name) => userEvent.click(button(name))
const choose = (name, time) => userEvent.selectOptions(select(name), time)
const addMonday = 'Adicionar período de segunda-feira'
const addTuesday = 'Adicionar período de terça-feira'
const save = 'Guardar horário'
const saveAnyway = 'Guardar mesmo assim'

describe('the working hours page', () => {
  it('lists the seven days of the first physiotherapist', async () => {
    openPage()

    const monday = await findDay('Segunda-feira')
    expect(monday.getAllByRole('combobox')).toHaveLength(4)
    expect(select('Segunda-feira, período 2, início')).toHaveValue('14:30')
    expect(select('Segunda-feira, período 2, fim')).toHaveValue('19:30')
    expect((await findDay('Domingo')).getByText('Não trabalha')).toBeVisible()
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual([
      'Segunda-feira',
      'Terça-feira',
      'Quarta-feira',
      'Quinta-feira',
      'Sexta-feira',
      'Sábado',
      'Domingo',
    ])
    expect(
      screen.getByRole('link', { name: 'Joana Sarmento' }),
    ).toHaveAttribute('aria-current', 'true')
  })

  it('shows the week of the physiotherapist chosen and keeps it in the address', async () => {
    const { router } = openPage()
    await findDay('Segunda-feira')

    await userEvent.click(screen.getByRole('link', { name: 'Duarte Meireles' }))

    await waitFor(() =>
      expect(select('Terça-feira, período 1, início')).toHaveValue('10:00'),
    )
    expect(router.state.location.search).toBe('?fisioterapeuta=duarte')
    expect(
      (await findDay('Segunda-feira')).getByText('Não trabalha'),
    ).toBeVisible()
  })

  it('shows no choice with a single physiotherapist', async () => {
    openPage({ physiotherapists: [joana] })
    await findDay('Segunda-feira')

    expect(
      screen.queryByRole('navigation', { name: 'Fisioterapeuta' }),
    ).toBeNull()
  })

  it('adds and removes periods, moving the focus along', async () => {
    openPage()
    await findDay('Terça-feira')

    await press(addTuesday)

    expect(select('Terça-feira, período 1, início')).toHaveFocus()
    expect(select('Terça-feira, período 1, fim')).toHaveValue('13:00')

    await press('Remover o período 1 de terça-feira')

    expect(button(addTuesday)).toHaveFocus()
    expect(
      (await findDay('Terça-feira')).getByText('Não trabalha'),
    ).toBeVisible()
  })

  it('offers no fifth period', async () => {
    openPage()
    await findDay('Segunda-feira')

    await press(addMonday)
    await press(addMonday)

    expect(screen.queryByRole('button', { name: addMonday })).toBeNull()
  })

  it('saves the whole week with the hours that were seen', async () => {
    const { saveWorkingHours } = openPage()
    await findDay('Segunda-feira')

    await choose('Segunda-feira, período 2, fim', '18:00')
    await press(save)

    expect(await screen.findByText('Horário guardado.')).toBeVisible()
    const newPeriods = [joanaSent[0], sent(1, '14:30', '18:00')]
    expect(saveWorkingHours).toHaveBeenLastCalledWith({
      physiotherapistId: 'joana',
      knownPeriods: joanaSent,
      newPeriods,
      confirmedAppointmentIds: [],
    })

    await press('Remover o período 1 de segunda-feira')
    expect(screen.queryByText('Horário guardado.')).toBeNull()
    await press(save)

    await waitFor(() => expect(saveWorkingHours).toHaveBeenCalledTimes(2))
    expect(saveWorkingHours).toHaveBeenLastCalledWith(
      expect.objectContaining({
        knownPeriods: newPeriods,
        newPeriods: [newPeriods[1]],
      }),
    )
  })

  it('saves an empty week', async () => {
    const { saveWorkingHours } = openPage()
    await findDay('Segunda-feira')

    await press('Remover o período 1 de segunda-feira')
    await press('Remover o período 1 de segunda-feira')
    await press(save)

    await screen.findByText('Horário guardado.')
    expect(saveWorkingHours).toHaveBeenCalledWith(
      expect.objectContaining({ newPeriods: [] }),
    )
  })

  it('shows each problem next to its period and saves nothing', async () => {
    const { saveWorkingHours } = openPage()
    await findDay('Segunda-feira')

    await choose('Segunda-feira, período 2, início', '13:00')
    await press(save)

    const start = select('Segunda-feira, período 2, início')
    expect(start).toHaveFocus()
    expect(start).toHaveAttribute('aria-invalid', 'true')
    expect(start).toHaveAccessibleDescription(
      'Este período sobrepõe-se a outro do mesmo dia ou começa quando ele acaba.',
    )
    expect(select('Segunda-feira, período 1, início')).not.toHaveAttribute(
      'aria-invalid',
    )
    expect(saveWorkingHours).not.toHaveBeenCalled()

    await choose('Segunda-feira, período 2, início', '20:00')

    expect(start).toHaveAccessibleDescription(
      'A hora de fim tem de ser depois da hora de início.',
    )
  })
})

describe('appointments left outside the new hours', () => {
  function warnThenSave() {
    return vi
      .fn()
      .mockResolvedValueOnce(affected)
      .mockResolvedValue({ outcome: 'saved' })
  }

  async function removeAfternoon() {
    await findDay('Segunda-feira')
    await press('Remover o período 2 de segunda-feira')
    await press(save)
  }

  it('are counted and linked to in the agenda before anything is saved', async () => {
    openPage({ saveWorkingHours: warnThenSave() })

    await removeAfternoon()

    expect(
      await screen.findByText(
        '1 consulta marcada fica fora do novo horário. Ainda nada foi guardado.',
      ),
    ).toBeVisible()
    const link = screen.getByRole('link', {
      name: 'segunda-feira, 6 de maio de 2030, 18:00, Ana Teste',
    })
    expect(link).toHaveAttribute(
      'href',
      '/gestao/agenda?dia=2030-05-06&fisioterapeuta=joana&consulta=appointment-1',
    )
    expect(link).toHaveAttribute('target', '_blank')
    expect(screen.queryByText('Horário guardado.')).toBeNull()
  })

  it('are confirmed by saving again', async () => {
    const saveWorkingHours = warnThenSave()
    openPage({ saveWorkingHours })
    await removeAfternoon()
    await screen.findByRole('link', { name: /Ana Teste/ })

    await press(saveAnyway)

    expect(await screen.findByText('Horário guardado.')).toBeVisible()
    expect(saveWorkingHours).toHaveBeenLastCalledWith(
      expect.objectContaining({ confirmedAppointmentIds: ['appointment-1'] }),
    )
    expect(screen.queryByRole('link', { name: /Ana Teste/ })).toBeNull()
  })

  it('are asked about again after the week is changed', async () => {
    const saveWorkingHours = warnThenSave()
    openPage({ saveWorkingHours })
    await removeAfternoon()
    await screen.findByRole('link', { name: /Ana Teste/ })

    await choose('Segunda-feira, período 1, fim', '12:00')

    expect(screen.queryByRole('link', { name: /Ana Teste/ })).toBeNull()
    await press(save)
    await waitFor(() => expect(saveWorkingHours).toHaveBeenCalledTimes(2))
    expect(saveWorkingHours).toHaveBeenLastCalledWith(
      expect.objectContaining({ confirmedAppointmentIds: [] }),
    )
  })

  it('are shown anew when they changed meanwhile', async () => {
    const saveWorkingHours = vi
      .fn()
      .mockResolvedValueOnce(affected)
      .mockResolvedValue({ ...affected, changedSinceWarning: true })
    openPage({ saveWorkingHours })
    await removeAfternoon()
    await screen.findByRole('link', { name: /Ana Teste/ })

    await press(saveAnyway)

    expect(
      await screen.findByText(/As consultas afetadas mudaram/),
    ).toBeVisible()
    expect(screen.queryByText('Horário guardado.')).toBeNull()
  })
})

describe('a week that cannot be saved', () => {
  it('shows the current hours after someone else changed them', async () => {
    const fetchWorkingHours = vi
      .fn()
      .mockResolvedValueOnce(joanaRows)
      .mockResolvedValue([row(3, '08:00', '12:00')])
    openPage({
      fetchWorkingHours,
      saveWorkingHours: async () => ({ outcome: 'hours_changed' }),
    })
    await findDay('Segunda-feira')

    await press(save)

    expect(
      await screen.findByText(/alterado entretanto por outra pessoa/),
    ).toBeVisible()
    expect(select('Segunda-feira, período 1, início')).toHaveValue('09:00')

    await press('Ver o horário atual')

    await waitFor(() =>
      expect(select('Quarta-feira, período 1, início')).toHaveValue('08:00'),
    )
    expect(
      screen.queryByText(/alterado entretanto por outra pessoa/),
    ).toBeNull()
  })

  it('keeps what was typed after a failure', async () => {
    openPage({ saveWorkingHours: async () => ({ outcome: 'failed' }) })
    await findDay('Segunda-feira')

    await choose('Segunda-feira, período 2, fim', '18:00')
    await press(save)

    expect(await screen.findByText(/Não foi possível guardar\./)).toBeVisible()
    expect(select('Segunda-feira, período 2, fim')).toHaveValue('18:00')
  })

  it('offers another try when the hours cannot be read', async () => {
    openPage({
      fetchWorkingHours: async () => {
        throw new Error('offline')
      },
    })

    expect(
      await screen.findByText(
        'Não foi possível carregar o horário.',
        {},
        { timeout: 20000 },
      ),
    ).toBeVisible()
    expect(button('Tentar de novo')).toBeVisible()
  })

  it('says when there is no physiotherapist', async () => {
    openPage({ physiotherapists: [] })

    expect(
      await screen.findByText(
        'Não há fisioterapeutas ativos.',
        {},
        { timeout: 20000 },
      ),
    ).toBeVisible()
  })
})
