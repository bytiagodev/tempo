import { expect, test } from '@playwright/test'
import {
  addAppointment,
  addPatient,
  removeAgendaData,
} from './support/agendaData.js'
import { pageHeading, signInAsDemo } from './support/backofficeSignIn.js'
import { referencePattern } from './support/bookingSite.js'
import { findAppointmentsByPhone } from './support/database.js'
import {
  endOfSession,
  findDeskDay,
  sessionName,
} from './support/deskBooking.js'

const joana = 'Joana Sarmento'
const duarte = 'Duarte Meireles'
const known = { fullName: 'Ensaio Agenda Antónia', phone: '966000101' }
const created = { fullName: 'Ensaio Agenda Estreante', phone: '966000102' }

test.beforeEach(removeAgendaData)
test.afterAll(removeAgendaData)

function choice(page, text) {
  return page.locator('label').filter({ hasText: text })
}

async function openFromAgenda(page, lisbonDay, physiotherapistName) {
  await page.goto(`/gestao/agenda?dia=${lisbonDay}`)
  if (physiotherapistName) {
    await page
      .getByRole('navigation', { name: 'Fisioterapeuta' })
      .getByRole('link', { name: physiotherapistName })
      .click()
    await expect(page).toHaveURL(/fisioterapeuta=/)
  }
  await page.getByRole('link', { name: 'Marcar consulta' }).click()
  await expect(pageHeading(page, 'Marcar consulta')).toBeVisible()
  await expect(page.getByLabel('Dia', { exact: true })).toHaveValue(lisbonDay)
}

async function chooseKnownPatient(page, searchText) {
  await page.getByLabel('Procurar por nome ou telemóvel').fill(searchText)
  await page.getByRole('button', { name: known.fullName }).click()
}

async function typeNewPatient(page, { fullName, phone }) {
  await page.getByRole('button', { name: 'Criar paciente' }).click()
  await page.getByLabel('Nome', { exact: true }).fill(fullName)
  await page.getByLabel('Telemóvel', { exact: true }).fill(phone)
}

async function chooseSessionAt(page, time) {
  await choice(page, sessionName).click()
  await choice(page, time).click()
}

function confirm(page) {
  return page.getByRole('button', { name: 'Marcar consulta' }).click()
}

async function expectBooked(page, { fullName, phone }, { lisbonDay, time }) {
  const panel = page.getByRole('dialog', { name: fullName })
  await expect(panel.getByText('Consulta marcada.')).toBeVisible()
  await expect(panel).toContainText('Na receção')
  await expect(page).toHaveURL(new RegExp(`dia=${lisbonDay}`))

  const appointments = findAppointmentsByPhone(phone)
  expect(appointments).toHaveLength(1)
  const [appointment] = appointments
  expect(appointment).toMatchObject({
    full_name: fullName,
    service_name: sessionName,
    status: 'confirmada',
    source: 'rececao',
    lisbon_start: `${lisbonDay} ${time}`,
    duration_minutes: 45,
  })
  expect(appointment.reference).toMatch(referencePattern)
  await expect(panel).toContainText(appointment.reference)
  await expect(panel).toContainText(appointment.physiotherapist_name)

  return appointment
}

function recordAddresses(page) {
  const addresses = []
  page.on('request', (request) => addresses.push(request.url()))
  page.on('framenavigated', (frame) => addresses.push(frame.url()))

  return addresses
}

for (const profile of ['admin', 'reception']) {
  test(`${profile} books for a patient of the clinic with the physiotherapist of the agenda`, async ({
    page,
  }) => {
    addPatient(known)
    const { lisbonDay, times } = findDeskDay([joana])
    await signInAsDemo(page, profile)
    await openFromAgenda(page, lisbonDay, joana)
    await expect(page.getByRole('radio', { name: joana })).toBeChecked()

    await chooseKnownPatient(page, 'agenda antonia')
    await chooseSessionAt(page, times[1])
    await confirm(page)

    const appointment = await expectBooked(page, known, {
      lisbonDay,
      time: times[1],
    })
    expect(appointment.physiotherapist_name).toBe(joana)
  })

  test(`${profile} books for a new patient without a preference`, async ({
    page,
  }) => {
    const { lisbonDay, times } = findDeskDay([joana, duarte])
    await signInAsDemo(page, profile)
    await openFromAgenda(page, lisbonDay)
    await expect(
      page.getByRole('radio', { name: 'Sem preferência' }),
    ).toBeChecked()
    const addresses = recordAddresses(page)

    await typeNewPatient(page, created)
    await chooseSessionAt(page, times[0])
    await confirm(page)

    const appointment = await expectBooked(page, created, {
      lisbonDay,
      time: times[0],
    })
    expect([joana, duarte]).toContain(appointment.physiotherapist_name)
    expect(addresses.length).toBeGreaterThan(0)
    expect(decodeURIComponent(addresses.join(' '))).not.toMatch(
      /Estreante|966000102/,
    )
  })
}

test('a new patient who already exists is offered, by phone and name, and used', async ({
  page,
}) => {
  addPatient(known)
  const { lisbonDay, times } = findDeskDay([joana])
  await signInAsDemo(page, 'reception')
  await openFromAgenda(page, lisbonDay, joana)

  await typeNewPatient(page, known)
  await chooseSessionAt(page, times[0])
  await confirm(page)
  await expect(
    page.getByText('Já existe um paciente com este nome e telemóvel:'),
  ).toBeVisible()
  expect(findAppointmentsByPhone(known.phone)).toEqual([])

  await page.getByRole('button', { name: 'Usar este paciente' }).click()
  await confirm(page)
  await expectBooked(page, known, { lisbonDay, time: times[0] })
})

test('a time taken meanwhile is said, keeps what was typed and shows what is left', async ({
  page,
}) => {
  const { lisbonDay, times } = findDeskDay([joana])
  const [takenTime] = times
  const laterTime = times.at(-1)
  await signInAsDemo(page, 'reception')
  await openFromAgenda(page, lisbonDay, joana)
  await typeNewPatient(page, created)
  await chooseSessionAt(page, takenTime)

  addAppointment({
    patientName: 'Ensaio Agenda Mais Rápida',
    phone: '966000103',
    physiotherapistName: joana,
    lisbonDay,
    startTime: takenTime,
    endTime: endOfSession(takenTime),
    status: 'confirmada',
  })
  await confirm(page)

  await expect(
    page.getByText('Esta hora acabou de ficar ocupada.'),
  ).toBeVisible()
  await expect(choice(page, takenTime)).toHaveCount(0)
  await expect(page.getByLabel('Nome', { exact: true })).toHaveValue(
    created.fullName,
  )
  await expect(page.getByLabel('Telemóvel', { exact: true })).toHaveValue(
    created.phone,
  )
  expect(findAppointmentsByPhone(created.phone)).toEqual([])

  await choice(page, laterTime).click()
  await confirm(page)
  await expectBooked(page, created, { lisbonDay, time: laterTime })
})

test('a lost connection never looks like a booking and allows another try', async ({
  page,
  context,
}) => {
  const { lisbonDay, times } = findDeskDay([joana])
  await signInAsDemo(page, 'reception')
  await openFromAgenda(page, lisbonDay, joana)
  await typeNewPatient(page, created)
  await chooseSessionAt(page, times[0])

  await context.setOffline(true)
  await confirm(page)
  await expect(
    page.getByText('Não foi possível confirmar a marcação.'),
  ).toBeVisible()
  await expect(page.getByLabel('Nome', { exact: true })).toHaveValue(
    created.fullName,
  )
  expect(findAppointmentsByPhone(created.phone)).toEqual([])

  await context.setOffline(false)
  await confirm(page)
  await expectBooked(page, created, { lisbonDay, time: times[0] })
})
