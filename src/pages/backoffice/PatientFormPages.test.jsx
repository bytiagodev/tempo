import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { patientListMemory } from '@/lib/patientListMemory'
import { loadNeededRoutes } from '@/lib/loadNeededRoutes'
import {
  createPatientDetailsLoader,
  createPatientRecordLoader,
} from '@/lib/patientRecordLoader'
import {
  createPatientSaveAction,
  patientSavePath,
} from '@/lib/patientSaveAction'
import { savedPatientNotice } from '@/lib/savedPatientNotice'
import { createSignOutAction, signOutPath } from '@/lib/signOutAction'
import { createBackofficeRoutes } from '@/pages/backoffice/backofficeRoutes'

const id = '0b6f0c9e-1d2a-4b3c-8d4e-5f6a7b8c9d0e'
const otherId = '1c7a1d0f-2e3b-4c4d-9e5f-6a7b8c9d0e1f'
const recordPath = `/gestao/pacientes/${id}`
const editPath = `${recordPath}/editar`
const newPath = '/gestao/pacientes/novo'
const stored = {
  fullName: 'Maria Silva',
  phone: '912345678',
  email: 'maria@example.com',
  nif: '123456789',
  internalNote: 'Prefere vir de manhã.',
}

beforeAll(async () => {
  await Promise.all([
    import('@/pages/backoffice/BackofficeLayout'),
    import('@/pages/backoffice/BackofficeAccessError'),
    import('@/pages/backoffice/PatientPage'),
    import('@/pages/backoffice/PatientListPage'),
    import('@/pages/backoffice/NewPatientPage'),
    import('@/pages/backoffice/EditPatientPage'),
  ])
}, 30000)

beforeEach(() => {
  savedPatientNotice.forget()
  patientListMemory.forgetEverything()
})

const saved = async ({ patientId }) => ({ outcome: 'saved', patientId })

function openPage({
  path = editPath,
  state,
  entriesBefore = [],
  role = 'rececao',
  savePatient = vi.fn(saved),
  fetchDetails = vi.fn(async () => stored),
  fetchRecord = vi.fn(async () => ({ patient: stored, appointments: [] })),
} = {}) {
  let signedIn = true
  const readStaffSession = vi.fn(async () =>
    signedIn
      ? { status: 'staff', staff: { id: '1', fullName: 'Rita', role } }
      : { status: 'signed_out' },
  )
  const router = createMemoryRouter(
    [
      createBackofficeRoutes(
        readStaffSession,
        () => null,
        () => null,
        undefined,
        undefined,
        undefined,
        createPatientRecordLoader(fetchRecord),
        createPatientDetailsLoader(fetchDetails),
      ),
      {
        path: patientSavePath,
        action: createPatientSaveAction(savePatient),
      },
      {
        path: '/gestao/consulta/lista-pacientes',
        action: async () => ({ outcome: 'failed' }),
      },
      {
        path: signOutPath,
        action: createSignOutAction(
          async () => {
            signedIn = false
            return 'signed_out'
          },
          () => savedPatientNotice.forget(),
        ),
      },
      { path: '/gestao/entrar', Component: () => <p>Página de entrada</p> },
    ],
    {
      dataStrategy: loadNeededRoutes,
      initialEntries: [...entriesBefore, { pathname: path, state }],
      initialIndex: entriesBefore.length,
    },
  )
  render(<RouterProvider router={router} />)

  return { router, savePatient, fetchDetails, fetchRecord }
}

function findHeading(name) {
  return screen.findByRole('heading', { level: 1, name }, { timeout: 20000 })
}

const field = (name) => screen.getByRole('textbox', { name })
const nameField = () => field('Nome')
const phoneField = () => field('Telemóvel')
const emailField = () => field('Email (opcional)')
const nifField = () => field('NIF (opcional)')
const noteField = () => field('Nota interna (opcional)')

async function replaceText(control, text) {
  await userEvent.clear(control)
  if (text) await userEvent.type(control, text)
}

const press = (name) => userEvent.click(screen.getByRole('button', { name }))
const createButton = 'Criar paciente'
const saveButton = 'Guardar alterações'
const saveAnywayButton = 'Guardar mesmo assim'

async function fillNewPatient() {
  await userEvent.type(nameField(), '  Rui   Costa ')
  await userEvent.type(phoneField(), '+351 936 000 111')
}

const notice = () => within(screen.getByRole('main')).getByRole('alert')

describe('the new patient form', () => {
  const openNew = (options) => openPage({ path: newPath, ...options })

  it('opens empty, says the data is invented and hints at the note', async () => {
    openNew()
    await findHeading('Novo paciente')

    for (const control of screen.getAllByRole('textbox')) {
      expect(control).toHaveValue('')
      expect(control).toHaveAttribute('autocomplete', 'off')
    }
    expect(
      screen.getByText('Demonstração: use apenas dados inventados.'),
    ).toBeInTheDocument()
    expect(noteField()).toHaveAccessibleDescription(
      'Só notas práticas, como horários. Nada sobre saúde.',
    )
    expect(phoneField()).toHaveAttribute('type', 'tel')
    expect(emailField()).toHaveAttribute('type', 'email')
    expect(nifField()).toHaveAttribute('inputmode', 'numeric')
    await waitFor(() =>
      expect(document.title).toBe('Novo paciente | Tempo Fisioterapia'),
    )
  })

  it('saves the cleaned details and opens the new record, which says so', async () => {
    const { router, savePatient } = openNew({ role: 'admin' })
    await findHeading('Novo paciente')

    await fillNewPatient()
    await press(createButton)

    await findHeading('Maria Silva')
    const [sent] = savePatient.mock.calls[0]
    expect(sent).toEqual({
      isNew: true,
      patientId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      knownDetails: [],
      details: {
        fullName: 'Rui Costa',
        phone: '936000111',
        email: null,
        nif: null,
        internalNote: null,
      },
    })
    expect(router.state.location.pathname).toBe(
      `/gestao/pacientes/${sent.patientId}`,
    )
    expect(await screen.findByText('Paciente criado.')).toBeInTheDocument()
    expect(router.state.historyAction).toBe('REPLACE')
  })

  it('refuses what is not valid, without sending, with the focus on the first', async () => {
    const { savePatient } = openNew()
    await findHeading('Novo paciente')

    await userEvent.type(phoneField(), '223456789')
    await userEvent.type(emailField(), 'rui@')
    await userEvent.type(nifField(), '000 000 000')
    await userEvent.click(noteField())
    await userEvent.paste('a'.repeat(201))
    await press(createButton)

    await waitFor(() => expect(nameField()).toHaveFocus())
    expect(nameField()).toHaveAccessibleDescription('Escreva o nome.')
    expect(phoneField()).toHaveAccessibleDescription(
      'Escreva um telemóvel português, com 9 algarismos.',
    )
    expect(emailField()).toHaveAccessibleDescription('Escreva um email válido.')
    expect(nifField()).toHaveAccessibleDescription('Este NIF não é válido.')
    expect(noteField()).toHaveAccessibleDescription(
      /A nota pode ter até 200 caracteres\./,
    )
    for (const control of screen.getAllByRole('textbox')) {
      expect(control).toHaveAttribute('aria-invalid', 'true')
    }
    expect(savePatient).not.toHaveBeenCalled()
  })

  it('refuses a duplicate with a link to that patient and keeps the text', async () => {
    openNew({
      savePatient: async () => ({
        outcome: 'patient_exists',
        otherPatientId: otherId,
      }),
    })
    await findHeading('Novo paciente')

    await fillNewPatient()
    await press(createButton)

    await waitFor(() =>
      expect(notice()).toHaveTextContent(
        'Já existe um paciente com este nome e telemóvel.',
      ),
    )
    expect(
      within(notice()).getByRole('link', {
        name: 'Abrir a ficha desse paciente',
      }),
    ).toHaveAttribute('href', `/gestao/pacientes/${otherId}`)
    expect(notice().firstChild).toHaveFocus()
    expect(nameField()).toHaveValue('  Rui   Costa ')

    await userEvent.type(phoneField(), '{backspace}2')
    expect(notice()).toBeEmptyDOMElement()
  })

  it('keeps everything after a failure and tries again as the same patient', async () => {
    const savePatient = vi
      .fn(saved)
      .mockResolvedValueOnce({ outcome: 'failed' })
    openNew({ savePatient })
    await findHeading('Novo paciente')

    await fillNewPatient()
    await press(createButton)

    await waitFor(() =>
      expect(notice()).toHaveTextContent(
        'Não foi possível guardar. Tente de novo: se já ficou guardado, não fica repetido.',
      ),
    )
    expect(nameField()).toHaveValue('  Rui   Costa ')
    await replaceText(nameField(), 'Rui Costa Reis')
    await press(createButton)

    await findHeading('Maria Silva')
    const [[first], [second]] = savePatient.mock.calls
    expect(second.patientId).toBe(first.patientId)
    expect(second.knownDetails).toEqual([first.details])
    expect(second.details.fullName).toBe('Rui Costa Reis')
  })

  it('sends once however many times it is pressed', async () => {
    let answer
    const savePatient = vi.fn(
      () =>
        new Promise((resolve) => {
          answer = resolve
        }),
    )
    const { router } = openNew({ savePatient })
    await findHeading('Novo paciente')

    await fillNewPatient()
    await press(createButton)
    await userEvent.click(
      await screen.findByRole('button', { name: 'A guardar' }),
    )
    await userEvent.type(nameField(), '{Enter}')
    await act(() => router.navigate('/gestao/pacientes'))

    expect(savePatient).toHaveBeenCalledTimes(1)
    expect(router.state.location.pathname).toBe(newPath)

    await act(async () =>
      answer({
        outcome: 'saved',
        patientId: savePatient.mock.calls[0][0].patientId,
      }),
    )
    await findHeading('Maria Silva')
  })

  it('goes back to the list it was opened from', async () => {
    const listEntry = '/gestao/pacientes?pagina=2'
    const { router } = openNew({
      entriesBefore: [listEntry],
      state: { openedFromList: true },
    })
    await findHeading('Novo paciente')

    await userEvent.click(
      screen.getByRole('link', { name: 'Voltar aos pacientes' }),
    )

    await waitFor(() => expect(router.state.historyAction).toBe('POP'))
  })

  it('leaves without asking when nothing was sent', async () => {
    openNew()
    await findHeading('Novo paciente')
    await userEvent.type(nameField(), 'Rui')

    await userEvent.click(
      screen.getByRole('link', { name: 'Voltar aos pacientes' }),
    )

    await findHeading('Pacientes')
  })

  it('leaves nothing typed after signing out, also after going back', async () => {
    const { router } = openNew()
    await findHeading('Novo paciente')
    await userEvent.type(nameField(), 'Rui Costa')

    await userEvent.click(screen.getAllByRole('button', { name: 'Sair' })[0])
    await screen.findByText('Página de entrada')
    await act(() => router.navigate(-1))

    await screen.findByText('Página de entrada')
    expect(screen.queryByDisplayValue('Rui Costa')).not.toBeInTheDocument()
  })
})

describe('the edit form', () => {
  it('opens with what is on the record', async () => {
    openPage()
    await findHeading('Editar paciente')

    expect(nameField()).toHaveValue('Maria Silva')
    expect(phoneField()).toHaveValue('912 345 678')
    expect(emailField()).toHaveValue('maria@example.com')
    expect(nifField()).toHaveValue('123456789')
    expect(noteField()).toHaveValue('Prefere vir de manhã.')
    expect(
      screen.getByText('Demonstração: use apenas dados inventados.'),
    ).toBeInTheDocument()
    expect(document.title).toBe('Editar paciente | Tempo Fisioterapia')
  })

  it('goes back to the record it was opened from, which shows the new data and says so', async () => {
    let onRecord = stored
    const { router, savePatient } = openPage({
      path: recordPath,
      fetchRecord: async () => ({ patient: onRecord, appointments: [] }),
      savePatient: vi.fn(async ({ patientId, details }) => {
        onRecord = details
        return { outcome: 'saved', patientId }
      }),
    })
    await findHeading('Maria Silva')
    await userEvent.click(screen.getByRole('link', { name: 'Editar' }))
    await findHeading('Editar paciente')

    await replaceText(nameField(), 'Maria Silva Costa')
    await replaceText(emailField(), '')
    await press(saveButton)

    await findHeading('Maria Silva Costa')
    expect(await screen.findByText('Alterações guardadas.')).toBeInTheDocument()
    expect(screen.getByText('Sem email')).toBeInTheDocument()
    expect(router.state.historyAction).toBe('POP')
    expect(savePatient.mock.calls[0][0]).toMatchObject({
      isNew: false,
      patientId: id,
      knownDetails: [stored],
      details: { fullName: 'Maria Silva Costa', email: null },
    })
  })

  it('opens the record in its place when it was opened by its address', async () => {
    const { router } = openPage()
    await findHeading('Editar paciente')

    await press(saveButton)

    await findHeading('Maria Silva')
    expect(router.state.location.pathname).toBe(recordPath)
    expect(router.state.historyAction).toBe('REPLACE')
  })

  it('says it was saved only once', async () => {
    const { router } = openPage()
    await findHeading('Editar paciente')
    await press(saveButton)
    await screen.findByText('Alterações guardadas.')

    await act(() => router.navigate('/gestao/pacientes'))
    await findHeading('Pacientes')
    await act(() => router.navigate(recordPath))
    await findHeading('Maria Silva')

    expect(screen.queryByText('Alterações guardadas.')).not.toBeInTheDocument()
  })

  it('shows what someone else changed next to what was typed, and saves only when asked again', async () => {
    const current = {
      ...stored,
      phone: '936000222',
      internalNote: 'Às terças.',
    }
    const savePatient = vi
      .fn(saved)
      .mockResolvedValueOnce({ outcome: 'patient_changed', current })
    openPage({ savePatient })
    await findHeading('Editar paciente')

    await replaceText(emailField(), 'nova@example.com')
    await replaceText(noteField(), 'Só de manhã.')
    await press(saveButton)

    await waitFor(() =>
      expect(notice()).toHaveTextContent(
        'Este paciente foi alterado entretanto e nada foi guardado.',
      ),
    )
    expect(notice().firstChild).toHaveFocus()
    expect(savePatient).toHaveBeenCalledTimes(1)
    expect(emailField()).toHaveValue('nova@example.com')
    expect(phoneField()).toHaveValue('936 000 222')
    expect(phoneField()).toHaveAccessibleDescription(
      'Alterado entretanto por outra pessoa. Antes: 912 345 678',
    )
    expect(noteField()).toHaveValue('Só de manhã.')
    expect(noteField()).toHaveAccessibleDescription(
      /Na ficha está agora: Às terças\./,
    )

    await press(saveAnywayButton)

    await findHeading('Maria Silva')
    expect(savePatient.mock.calls[1][0]).toMatchObject({
      knownDetails: [current],
      details: {
        phone: '936000222',
        email: 'nova@example.com',
        internalNote: 'Só de manhã.',
      },
    })
  })

  it('can take the value on the record instead of the typed one', async () => {
    openPage({
      savePatient: async () => ({
        outcome: 'patient_changed',
        current: { ...stored, fullName: 'Maria S. Costa' },
      }),
    })
    await findHeading('Editar paciente')
    await replaceText(nameField(), 'Maria Silva Reis')
    await press(saveButton)

    await userEvent.click(
      await screen.findByRole('button', { name: 'Usar o da ficha: Nome' }),
    )

    expect(nameField()).toHaveValue('Maria S. Costa')
    expect(nameField()).toHaveFocus()
    expect(screen.queryByText(/Na ficha está agora/)).not.toBeInTheDocument()
  })

  it('does not take its own unanswered save for someone else’s', async () => {
    const savePatient = vi
      .fn(saved)
      .mockResolvedValueOnce({ outcome: 'failed' })
    openPage({ savePatient })
    await findHeading('Editar paciente')

    await replaceText(nameField(), 'Maria Reis')
    await press(saveButton)
    await waitFor(() => expect(notice()).not.toBeEmptyDOMElement())
    await replaceText(nameField(), 'Maria Reis Costa')
    await press(saveButton)

    await findHeading('Maria Silva')
    const [[first], [second]] = savePatient.mock.calls
    expect(second.knownDetails).toEqual([stored, first.details])
  })

  it.each([
    [
      'a duplicate',
      { outcome: 'patient_exists', otherPatientId: otherId },
      'Já existe um paciente com este nome e telemóvel.',
    ],
    [
      'a change that could not be read',
      { outcome: 'unread_change' },
      'Este paciente foi alterado entretanto e nada foi guardado. Tente de novo para ver o que mudou.',
    ],
    [
      'a patient who is gone',
      { outcome: 'patient_not_found' },
      'Este paciente já não existe. Nada foi guardado.',
    ],
    [
      'details the database refuses',
      { outcome: 'invalid_details' },
      'Confirme o nome, o telemóvel, o email, o NIF e a nota.',
    ],
    ['a failure', { outcome: 'failed' }, 'Não foi possível guardar.'],
  ])('says so for %s and keeps the text', async (unused, answer, text) => {
    openPage({ savePatient: async () => answer })
    await findHeading('Editar paciente')
    await replaceText(nameField(), 'Maria Reis')

    await press(saveButton)

    await waitFor(() => expect(notice()).toHaveTextContent(text))
    expect(notice().firstChild).toHaveFocus()
    expect(nameField()).toHaveValue('Maria Reis')
    expect(screen.getByRole('button', { name: saveButton })).toBeEnabled()
  })

  it('keeps the typed text when the page is read again', async () => {
    const fetchDetails = vi.fn(async () => stored)
    const { router } = openPage({ fetchDetails })
    await findHeading('Editar paciente')
    await replaceText(nameField(), 'Maria Reis')
    fetchDetails.mockRejectedValue(new Error('network'))

    await act(() => router.revalidate())

    expect(nameField()).toHaveValue('Maria Reis')
  })

  it.each([
    ['an id that is not a UUID', '/gestao/pacientes/abc/editar'],
    ['an id that matches nobody', editPath],
  ])('has no form for %s', async (unused, path) => {
    openPage({ path, fetchDetails: async () => null })
    await findHeading('Editar paciente')

    expect(
      screen.getByText('Este paciente não existe ou o endereço está errado.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('offers to try again when the patient could not be read', async () => {
    const fetchDetails = vi
      .fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue(stored)
    openPage({ fetchDetails })
    await findHeading('Editar paciente')

    expect(
      screen.getByText('Não foi possível carregar o paciente.'),
    ).toBeInTheDocument()
    await press('Tentar de novo')

    await waitFor(() => expect(nameField()).toHaveValue('Maria Silva'))
  })
})
