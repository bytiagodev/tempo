import { expect, test } from '@playwright/test'
import { signInAsDemo } from './support/backofficeSignIn.js'
import { bookThroughApi } from './support/bookingApi.js'
import {
  inventPatient,
  noPreferenceChoice,
  referencePattern,
} from './support/bookingSite.js'
import {
  findAppointmentOf,
  findPhysiotherapistId,
  findServiceId,
} from './support/database.js'
import {
  findBusyFreeDay,
  linkToDay,
  openDayList,
  sessionServiceName,
} from './support/hoursSite.js'
import { removePatientsNamed } from './support/patientData.js'
import {
  findDayWithNothingBooked,
  readTimeOffIds,
  removeTimeOffExcept,
} from './support/timeOffData.js'

const namePrefix = 'Ensaio Ausencia'

let timeOffBefore

test.beforeEach(() => {
  timeOffBefore = readTimeOffIds()
  removePatientsNamed(namePrefix)
})

test.afterEach(() => {
  removeTimeOffExcept(timeOffBefore)
  removePatientsNamed(namePrefix)
})

async function openForm(page) {
  await page.goto('/gestao/ausencias')
  await page.getByRole('button', { name: 'Adicionar ausência' }).click()
  await expect(
    page.getByRole('heading', { name: 'Nova ausência' }),
  ).toBeVisible()
}

async function chooseWho(page, name) {
  await page.getByRole('group', { name: 'Quem' }).getByText(name).click()
}

function press(page, name) {
  return page.getByRole('button', { name, exact: true }).click()
}

test('reception closes a day for the clinic and opens it again', async ({
  page,
}) => {
  const day = findDayWithNothingBooked()
  const choices = {
    serviceId: findServiceId(sessionServiceName),
    physiotherapistChoice: noPreferenceChoice,
  }
  await openDayList(page, choices)
  await expect(linkToDay(page, day)).toHaveCount(1)

  await signInAsDemo(page, 'reception')
  await openForm(page)
  await chooseWho(page, 'Toda a clínica')
  await page.getByLabel('Primeiro dia').fill(day)
  await expect(page.getByLabel('Último dia')).toHaveValue(day)
  await page.getByLabel('Motivo').selectOption('Férias da clínica')
  await press(page, 'Guardar ausência')

  await expect(page.getByText('Ausência guardada.')).toBeVisible()
  const added = readTimeOffIds().filter((id) => !timeOffBefore.includes(id))
  expect(added).toHaveLength(1)

  await openDayList(page, choices)
  await expect(linkToDay(page, day)).toHaveCount(0)

  await page.goto('/gestao/ausencias')
  await page
    .getByRole('listitem')
    .filter({ hasText: 'Toda a clínica, Férias da clínica' })
    .getByRole('button', { name: /^Remover a ausência/ })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Remover ausência?' })
  await expect(dialog).toContainText('Férias da clínica')
  expect(readTimeOffIds()).toContain(added[0])
  await dialog.getByRole('button', { name: 'Remover ausência' }).click()

  await expect(page.getByText('Ausência removida.')).toBeVisible()
  expect(readTimeOffIds()).toEqual(timeOffBefore)

  await openDayList(page, choices)
  await expect(linkToDay(page, day)).toHaveCount(1)
})

test('an absence over booked appointments warns before it is saved', async ({
  page,
}) => {
  const joanaId = findPhysiotherapistId('Joana Sarmento')
  const { choices, times } = await findBusyFreeDay(page, joanaId)
  const earlier = inventPatient(`${namePrefix} Antes`)
  const later = inventPatient(`${namePrefix} Entretanto`)
  expect(await bookThroughApi({ ...choices, time: times[0] }, earlier)).toMatch(
    referencePattern,
  )

  await signInAsDemo(page, 'admin')
  await openForm(page)
  await chooseWho(page, 'Joana Sarmento')
  await page.getByLabel('Primeiro dia').fill(choices.lisbonDay)
  await press(page, 'Guardar ausência')

  const warning = page.getByRole('main').getByRole('alert')
  await expect(warning).toContainText(
    'dentro deste período. Ainda nada foi guardado.',
  )
  const earlierLink = warning.getByRole('link', { name: earlier.fullName })
  await expect(earlierLink).toBeVisible()
  expect(readTimeOffIds()).toEqual(timeOffBefore)

  const [agendaTab] = await Promise.all([
    page.waitForEvent('popup'),
    earlierLink.click(),
  ])
  await expect(
    agendaTab.getByRole('dialog', { name: earlier.fullName }),
  ).toBeVisible()
  await agendaTab.close()

  expect(
    await bookThroughApi({ ...choices, time: times.at(-1) }, later),
  ).toMatch(referencePattern)
  await press(page, 'Guardar mesmo assim')

  await expect(warning).toContainText(
    'As consultas afetadas mudaram e nada foi guardado.',
  )
  await expect(
    warning.getByRole('link', { name: later.fullName }),
  ).toBeVisible()
  expect(readTimeOffIds()).toEqual(timeOffBefore)

  await press(page, 'Guardar mesmo assim')

  await expect(page.getByText('Ausência guardada.')).toBeVisible()
  expect(readTimeOffIds()).toHaveLength(timeOffBefore.length + 1)
  expect(findAppointmentOf(earlier.fullName).status).toBe('confirmada')
  expect(findAppointmentOf(later.fullName).status).toBe('confirmada')

  await openDayList(page, choices)
  await expect(linkToDay(page, choices.lisbonDay)).toHaveCount(0)
})
