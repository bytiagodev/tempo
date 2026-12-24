import { expect, test } from '@playwright/test'
import {
  addAppointment,
  lisbonToday,
  removeAgendaData,
} from './support/agendaData.js'
import { pageHeading, signInAsDemo } from './support/backofficeSignIn.js'
import { findAppointmentOf, setAppointmentStatus } from './support/database.js'

const pastDay = '2025-03-11'
const dayAfterPastDay = '2025-03-12'
const futureDay = '2031-03-18'

const patients = {
  past: 'Ensaio Agenda Do Passado',
  today: 'Ensaio Agenda Desta Noite',
  cancelled: 'Ensaio Agenda Desmarcada',
  replacement: 'Ensaio Agenda Em Seu Lugar',
}

test.beforeEach(() => {
  removeAgendaData()
  const joana = { physiotherapistName: 'Joana Sarmento' }
  addAppointment({
    ...joana,
    patientName: patients.past,
    phone: '910000001',
    lisbonDay: pastDay,
    startTime: '10:00',
    endTime: '10:45',
    status: 'confirmada',
  })
  addAppointment({
    ...joana,
    patientName: patients.today,
    phone: '910000002',
    lisbonDay: lisbonToday(),
    startTime: '00:00',
    endTime: '00:00:01',
    status: 'confirmada',
  })
  addAppointment({
    ...joana,
    patientName: patients.cancelled,
    phone: '910000003',
    lisbonDay: futureDay,
    startTime: '11:00',
    endTime: '11:45',
    status: 'cancelada',
  })
  addAppointment({
    ...joana,
    patientName: patients.replacement,
    phone: '910000004',
    lisbonDay: futureDay,
    startTime: '11:30',
    endTime: '12:15',
    status: 'confirmada',
  })
})
test.afterAll(removeAgendaData)

function card(page, patientName) {
  return page.getByRole('link', { name: patientName })
}

function panel(page, patientName) {
  return page.getByRole('dialog', { name: patientName })
}

function press(dialog, name) {
  return dialog.getByRole('button', { name }).click()
}

function statusOf(patientName) {
  return findAppointmentOf(patientName).status
}

for (const profile of ['admin', 'reception']) {
  test(`${profile} opens an appointment from the agenda, records it and undoes it`, async ({
    page,
  }) => {
    await signInAsDemo(page, profile)
    await page.goto(`/gestao/agenda?dia=${pastDay}`)
    await card(page, patients.past).click()

    const dialog = panel(page, patients.past)
    await expect(dialog).toContainText('910 000 001')
    await expect(dialog).toContainText('Sessão de fisioterapia')
    await expect(dialog).toContainText('Na receção')
    await expect(page).toHaveURL(/consulta=/)

    await press(dialog, 'Concluída')
    await expect(
      dialog.getByText('Consulta registada como concluída.'),
    ).toBeVisible()
    expect(statusOf(patients.past)).toBe('concluida')

    await page.reload()
    await expect(dialog.getByText('Concluída', { exact: true })).toBeVisible()
    await press(dialog, 'Repor como confirmada')
    await expect(
      dialog.getByText('Consulta reposta como confirmada.'),
    ).toBeVisible()
    expect(statusOf(patients.past)).toBe('confirmada')

    await press(dialog, 'Faltou')
    await expect(
      dialog.getByText('Consulta registada como falta.'),
    ).toBeVisible()
    await press(dialog, 'Fechar')
    await expect(dialog).toBeHidden()
    await expect(card(page, patients.past)).toContainText('Faltou')
    await expect(card(page, patients.past)).toBeFocused()
  })

  test(`${profile} opens an appointment from the Painel, which shows the change on the way back`, async ({
    page,
  }) => {
    await signInAsDemo(page, profile)
    await card(page, patients.today).click()

    const dialog = panel(page, patients.today)
    await expect(dialog.getByText('Por registar')).toBeVisible()
    await press(dialog, 'Faltou')
    await expect(
      dialog.getByText('Consulta registada como falta.'),
    ).toBeVisible()

    await page.goBack()
    await expect(pageHeading(page, 'Painel')).toBeVisible()
    await expect(card(page, patients.today)).toContainText('Faltou')
  })

  test(`${profile} cannot undo a cancellation when the time is taken`, async ({
    page,
  }) => {
    const { id } = findAppointmentOf(patients.cancelled)
    await signInAsDemo(page, profile)
    await page.goto(`/gestao/agenda?dia=${futureDay}&consulta=${id}`)

    const dialog = panel(page, patients.cancelled)
    await press(dialog, 'Repor como confirmada')
    await expect(dialog.getByRole('alert')).toContainText(
      'Esta hora já não está livre',
    )
    await expect(dialog.getByText('Cancelada', { exact: true })).toBeVisible()
    expect(statusOf(patients.cancelled)).toBe('cancelada')

    setAppointmentStatus(patients.replacement, 'cancelada')
    await press(dialog, 'Repor como confirmada')
    await expect(
      dialog.getByText('Consulta reposta como confirmada.'),
    ).toBeVisible()
    await expect(dialog.getByText(/a partir das 11:00/)).toBeVisible()
    expect(statusOf(patients.cancelled)).toBe('confirmada')
  })
}

test('a change made by someone else meanwhile is shown, not overwritten', async ({
  page,
}) => {
  const { id } = findAppointmentOf(patients.past)
  await signInAsDemo(page, 'reception')
  await page.goto(`/gestao/agenda?dia=${pastDay}&consulta=${id}`)
  const dialog = panel(page, patients.past)
  await expect(dialog).toBeVisible()

  setAppointmentStatus(patients.past, 'cancelada')
  await press(dialog, 'Concluída')

  await expect(dialog.getByRole('alert')).toContainText(
    'já tinha sido alterado',
  )
  await expect(dialog.getByText('Cancelada', { exact: true })).toBeVisible()
  expect(statusOf(patients.past)).toBe('cancelada')
})

test('a lost connection says the change was not saved and allows another try', async ({
  page,
  context,
}) => {
  const { id } = findAppointmentOf(patients.past)
  await signInAsDemo(page, 'reception')
  await page.goto(`/gestao/agenda?dia=${pastDay}&consulta=${id}`)
  const dialog = panel(page, patients.past)
  await expect(dialog).toBeVisible()

  await context.setOffline(true)
  await press(dialog, 'Concluída')
  await expect(dialog.getByRole('alert')).toContainText(
    'Não foi possível guardar a alteração.',
  )
  await expect(dialog.getByText('Por registar')).toBeVisible()
  expect(statusOf(patients.past)).toBe('confirmada')

  await context.setOffline(false)
  await press(dialog, 'Concluída')
  await expect(
    dialog.getByText('Consulta registada como concluída.'),
  ).toBeVisible()
})

test('an address with an appointment of another day says so and shows the day', async ({
  page,
}) => {
  const { id } = findAppointmentOf(patients.past)
  await signInAsDemo(page, 'reception')
  await page.goto(`/gestao/agenda?dia=${dayAfterPastDay}&consulta=${id}`)

  await expect(
    page.getByText('A consulta pedida não está neste dia.'),
  ).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.getByRole('link', { name: 'Dia anterior' }).click()
  await expect(card(page, patients.past)).toBeVisible()
})
