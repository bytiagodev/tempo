import { expect, test } from '@playwright/test'
import {
  dayLinks,
  fillDetails,
  inventPatient,
  nameField,
  referencePattern,
  sendButton,
  stepHeading,
  timeLinks,
} from './support/bookingSite.js'
import { findAppointmentsByPhone } from './support/database.js'

const serviceName = 'Sessão de fisioterapia'
const freeTimesThatOutlastOneBooking = 3

function readFreeTimeCount(dayLabel) {
  return Number(dayLabel.match(/(\d+)\s+horas?\s+livres?\s*$/)[1])
}

async function findLaterDay(page, minimumFreeTimes) {
  const dayLabels = await dayLinks(page).allInnerTexts()
  const position = dayLabels.findIndex(
    (dayLabel, index) =>
      index > 0 && readFreeTimeCount(dayLabel) >= minimumFreeTimes,
  )
  expect(
    position,
    `no day after the first one has ${minimumFreeTimes} or more free times`,
  ).toBeGreaterThan(0)

  return dayLinks(page).nth(position)
}

async function bookFromHomePage(page, choiceName) {
  const patient = inventPatient()

  await page.goto('/')
  await page
    .getByRole('main')
    .getByRole('link', { name: 'Marcar consulta' })
    .first()
    .click()
  await page.getByRole('link', { name: new RegExp(serviceName) }).click()

  await expect(
    stepHeading(page, 'Com quem quer marcar?'),
  ).toHaveAccessibleDescription('Passo 2 de 5')
  await page.getByRole('link', { name: new RegExp(`^${choiceName}`) }).click()

  await expect(stepHeading(page, 'Escolha o dia')).toBeVisible()
  const laterDay = await findLaterDay(page, freeTimesThatOutlastOneBooking)
  const dayAddress = await laterDay.getAttribute('href')
  const lisbonDay = new URL(dayAddress, page.url()).searchParams.get('dia')
  await laterDay.click()

  await expect(stepHeading(page, 'Escolha a hora')).toBeVisible()
  const firstTime = timeLinks(page).first()
  const time = await firstTime.innerText()
  await firstTime.click()

  await expect(stepHeading(page, 'Dados da marcação')).toBeVisible()
  await expect(
    page
      .getByRole('region', { name: 'As suas escolhas' })
      .getByText(choiceName, { exact: true }),
  ).toBeVisible()
  await fillDetails(page, patient)
  await sendButton(page).click()

  const confirmationHeading = page.getByRole('heading', {
    level: 1,
    name: 'Consulta marcada',
  })
  await expect(confirmationHeading).toBeVisible()
  await expect(page).toHaveURL('/marcar/confirmada')
  const reference = await page.getByText(referencePattern).innerText()

  const appointments = findAppointmentsByPhone(patient.phone)
  expect(appointments).toEqual([
    {
      reference,
      status: 'confirmada',
      source: 'online',
      full_name: patient.fullName,
      service_name: serviceName,
      physiotherapist_name: expect.any(String),
      lisbon_start: `${lisbonDay} ${time}`,
      duration_minutes: 45,
    },
  ])

  const [{ physiotherapist_name: physiotherapistName }] = appointments
  const bookedName = page
    .getByRole('region', { name: 'A sua consulta' })
    .getByText(physiotherapistName, { exact: true })
  await expect(bookedName).toBeVisible()

  await page.reload()
  await expect(confirmationHeading).toBeVisible()
  await expect(page.getByText(reference, { exact: true })).toBeVisible()
  await expect(bookedName).toBeVisible()

  await page.goBack()
  await expect(stepHeading(page, 'Escolha a hora')).toBeVisible()
  await expect(nameField(page)).toHaveCount(0)

  return { physiotherapistName, time }
}

test('a visitor books a consultation with a named physiotherapist from the home page', async ({
  page,
}) => {
  const { physiotherapistName, time } = await bookFromHomePage(
    page,
    'Duarte Meireles',
  )

  expect(physiotherapistName).toBe('Duarte Meireles')
  await expect(page.getByRole('link', { name: time, exact: true })).toHaveCount(
    0,
  )
})

test('a visitor books a consultation with no preference from the home page', async ({
  page,
}) => {
  const { physiotherapistName } = await bookFromHomePage(
    page,
    'Sem preferência',
  )

  expect(['Joana Sarmento', 'Duarte Meireles']).toContain(physiotherapistName)
})
