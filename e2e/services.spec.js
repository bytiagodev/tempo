import { expect, test } from '@playwright/test'
import { signInAsDemo } from './support/backofficeSignIn.js'
import { bookThroughApi } from './support/bookingApi.js'
import {
  findFreeTimes,
  inventPatient,
  referencePattern,
  stepHeading,
} from './support/bookingSite.js'
import { findAppointmentsByPhone } from './support/database.js'
import { removePatientsNamed } from './support/patientData.js'
import { readServices, restoreServices } from './support/serviceData.js'

const namePrefix = 'Ensaio Servico'
const assessmentName = 'Avaliação inicial'
const sessionName = 'Sessão de fisioterapia'

let originalServices

test.beforeEach(() => {
  originalServices = readServices()
  removePatientsNamed(namePrefix)
})

test.afterEach(() => {
  restoreServices(originalServices)
  removePatientsNamed(namePrefix)
})

async function openServices(page) {
  await signInAsDemo(page, 'admin')
  await page.goto('/gestao/servicos')
  await expect(serviceItem(page, sessionName)).toBeVisible()
}

function serviceItem(page, serviceName) {
  return page.getByRole('listitem', { name: serviceName })
}

function activeBox(page, serviceName) {
  return serviceItem(page, serviceName).getByRole('checkbox', {
    name: 'Ativo',
  })
}

async function save(page, serviceName) {
  const item = serviceItem(page, serviceName)
  await item.getByRole('button', { name: 'Guardar' }).click()
  await expect(item.getByText('Alterações guardadas.')).toBeVisible()
}

function priceListItem(page, serviceName) {
  return page
    .getByRole('main')
    .getByRole('listitem')
    .filter({ hasText: serviceName })
}

function serviceChoice(page, serviceName) {
  return page.getByRole('link', { name: new RegExp(serviceName) })
}

async function openBooking(page) {
  await page.goto('/marcar')
  await expect(stepHeading(page, 'Escolha o serviço')).toBeVisible()
}

test('a new price shows on the public prices page', async ({ page }) => {
  await openServices(page)
  await serviceItem(page, sessionName)
    .getByRole('textbox', { name: 'Preço (€)' })
    .fill('37,50')
  await save(page, sessionName)

  await page.goto('/precos-e-contactos')

  await expect(priceListItem(page, sessionName)).toContainText(/37,50\s€/)
})

test('a service turned off leaves the prices page and booking, then returns', async ({
  page,
}) => {
  await openServices(page)
  await activeBox(page, assessmentName).uncheck()
  await expect(
    serviceItem(page, assessmentName).getByText(
      'As consultas já marcadas mantêm-se.',
    ),
  ).toBeVisible()
  await save(page, assessmentName)
  await expect(activeBox(page, sessionName)).toBeDisabled()

  await page.goto('/precos-e-contactos')
  await expect(priceListItem(page, sessionName)).toBeVisible()
  await expect(priceListItem(page, assessmentName)).toHaveCount(0)
  await openBooking(page)
  await expect(serviceChoice(page, sessionName)).toBeVisible()
  await expect(serviceChoice(page, assessmentName)).toHaveCount(0)
  await expect(page.getByText('Comece pela avaliação.')).toHaveCount(0)

  await page.goto('/gestao/servicos')
  await activeBox(page, assessmentName).check()
  await save(page, assessmentName)

  await page.goto('/precos-e-contactos')
  await expect(priceListItem(page, assessmentName)).toBeVisible()
  await openBooking(page)
  await expect(serviceChoice(page, assessmentName)).toBeVisible()
})

test('a new duration applies to new bookings and leaves booked ones alone', async ({
  page,
}) => {
  const before = inventPatient(`${namePrefix} Antes`)
  const after = inventPatient(`${namePrefix} Depois`)
  const [bookedBefore] = await findFreeTimes(page, sessionName, 1)
  expect(await bookThroughApi(bookedBefore, before)).toMatch(referencePattern)

  await openServices(page)
  await serviceItem(page, sessionName)
    .getByRole('combobox', { name: 'Duração' })
    .selectOption('90')
  await save(page, sessionName)

  await openBooking(page)
  await expect(serviceChoice(page, sessionName)).toContainText('90 min')
  const [bookedAfter] = await findFreeTimes(page, sessionName, 1)
  expect(await bookThroughApi(bookedAfter, after)).toMatch(referencePattern)

  expect(findAppointmentsByPhone(before.phone)[0].duration_minutes).toBe(45)
  expect(findAppointmentsByPhone(after.phone)[0].duration_minutes).toBe(90)
})
