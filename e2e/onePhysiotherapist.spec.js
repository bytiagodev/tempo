import { expect, test } from '@playwright/test'
import {
  bookingAddress,
  dayLinks,
  fillDetails,
  inventPatient,
  sendButton,
  stepHeading,
  timeLinks,
} from './support/bookingSite.js'
import {
  findAppointmentsByPhone,
  findPhysiotherapistId,
  findServiceId,
  setPhysiotherapistActive,
} from './support/database.js'

const serviceName = 'Sessão de fisioterapia'
const remainingName = 'Joana Sarmento'
const inactiveName = 'Duarte Meireles'

test.beforeEach(() => {
  setPhysiotherapistActive(inactiveName, false)
})

test.afterEach(() => {
  setPhysiotherapistActive(inactiveName, true)
})

test('a clinic with one active physiotherapist books in four steps', async ({
  page,
}) => {
  const patient = inventPatient()

  await page.goto('/marcar')
  await expect(
    stepHeading(page, 'Escolha o serviço'),
  ).toHaveAccessibleDescription('Passo 1 de 4')
  await page.getByRole('link', { name: new RegExp(serviceName) }).click()

  await expect(stepHeading(page, 'Escolha o dia')).toHaveAccessibleDescription(
    'Passo 2 de 4',
  )
  await dayLinks(page).nth(1).click()
  await expect(stepHeading(page, 'Escolha a hora')).toBeVisible()
  await timeLinks(page).first().click()

  await expect(
    stepHeading(page, 'Dados da marcação'),
  ).toHaveAccessibleDescription('Passo 4 de 4')
  await expect(
    page.getByRole('region', { name: 'As suas escolhas' }),
  ).not.toContainText('Fisioterapeuta')
  await fillDetails(page, patient)
  await sendButton(page).click()

  await expect(
    page
      .getByRole('region', { name: 'A sua consulta' })
      .getByText(remainingName, { exact: true }),
  ).toBeVisible()
  expect(findAppointmentsByPhone(patient.phone)).toEqual([
    expect.objectContaining({
      physiotherapist_name: remainingName,
      service_name: serviceName,
    }),
  ])
})

test('a link to an inactive physiotherapist says so and offers other days', async ({
  page,
}) => {
  await page.goto(
    bookingAddress({
      serviceId: findServiceId(serviceName),
      physiotherapistChoice: findPhysiotherapistId(inactiveName),
    }),
  )

  await expect(stepHeading(page, 'Escolha o dia')).toHaveAccessibleDescription(
    'Passo 2 de 4 Já não é possível marcar com a pessoa que escolheu. Escolha um dos dias livres.',
  )
  expect(await dayLinks(page).count()).toBeGreaterThan(0)
})
