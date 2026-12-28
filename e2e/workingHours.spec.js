import { expect, test } from '@playwright/test'
import {
  addDaysToLisbonDay,
  lisbonDayOf,
  lisbonWeekday,
} from '../src/lib/time.js'
import { signInAsDemo } from './support/backofficeSignIn.js'
import { bookThroughApi } from './support/bookingApi.js'
import { inventPatient, referencePattern } from './support/bookingSite.js'
import {
  findAppointmentOf,
  findPhysiotherapistId,
  findServiceId,
  selectRows,
} from './support/database.js'
import {
  findBusyFreeDay,
  linkToDay,
  openDayList,
  sessionServiceName,
  weekdayNameOf,
} from './support/hoursSite.js'
import { removePatientsNamed } from './support/patientData.js'
import { readHours, restoreHours } from './support/workingHoursData.js'

const namePrefix = 'Ensaio Horario'
const sunday = 7

let joanaId
let originalHours

test.beforeEach(() => {
  joanaId = findPhysiotherapistId('Joana Sarmento')
  originalHours = readHours(joanaId)
  removePatientsNamed(namePrefix)
})

test.afterEach(() => {
  restoreHours(joanaId, originalHours)
  removePatientsNamed(namePrefix)
})

async function openHours(page) {
  await signInAsDemo(page, 'admin')
  await page.goto(`/gestao/horario?fisioterapeuta=${joanaId}`)
  await expect(page.getByRole('listitem', { name: 'Domingo' })).toBeVisible()
}

async function removeDay(page, dayName) {
  const removeButtons = page.getByRole('button', {
    name: new RegExp(`^Remover o período \\d de ${dayName.toLowerCase()}$`),
  })
  await expect(removeButtons.first()).toBeVisible()
  while ((await removeButtons.count()) > 0) await removeButtons.first().click()

  await expect(
    page.getByRole('listitem', { name: dayName }).getByText('Não trabalha'),
  ).toBeVisible()
}

function press(page, name) {
  return page.getByRole('button', { name }).click()
}

function firstSundayWithoutAbsence() {
  let day = addDaysToLisbonDay(lisbonDayOf(new Date()), 1)

  for (;;) {
    const isSunday = weekdayNameOf(day) === 'Domingo'
    const [{ total }] = selectRows(
      `select count(*) as total
       from public.time_off
       where starts_at < public.lisbon_timestamp(:'day'::date + 1, '00:00')
         and ends_at > public.lisbon_timestamp(:'day', '00:00')`,
      { day },
    )
    if (isSunday && total === 0) return day
    day = addDaysToLisbonDay(day, 1)
  }
}

test('removing a day warns about its appointments and closes it online', async ({
  page,
}) => {
  const { choices, times } = await findBusyFreeDay(page, joanaId)
  const dayName = weekdayNameOf(choices.lisbonDay)
  const earlier = inventPatient(`${namePrefix} Antes`)
  const later = inventPatient(`${namePrefix} Entretanto`)
  expect(await bookThroughApi({ ...choices, time: times[0] }, earlier)).toMatch(
    referencePattern,
  )

  await openHours(page)
  await removeDay(page, dayName)
  await press(page, 'Guardar horário')

  const warning = page.getByRole('main').getByRole('alert')
  await expect(warning).toContainText(
    'fora do novo horário. Ainda nada foi guardado.',
  )
  const earlierLink = warning.getByRole('link', { name: earlier.fullName })
  await expect(earlierLink).toBeVisible()
  expect(readHours(joanaId)).toEqual(originalHours)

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
  expect(readHours(joanaId)).toEqual(originalHours)

  await press(page, 'Guardar mesmo assim')

  await expect(page.getByText('Horário guardado.')).toBeVisible()
  expect(readHours(joanaId)).toEqual(
    originalHours.filter(
      ({ weekday }) => weekday !== lisbonWeekday(choices.lisbonDay),
    ),
  )
  expect(findAppointmentOf(earlier.fullName).status).toBe('confirmada')
  expect(findAppointmentOf(later.fullName).status).toBe('confirmada')

  await openDayList(page, choices)
  await expect(linkToDay(page, choices.lisbonDay)).toHaveCount(0)
})

function hoursIn(area) {
  return area.locator('dl > div')
}

async function expectPublicHours(page, lines) {
  const inner = { useInnerText: true }

  await expect(hoursIn(page.getByRole('contentinfo'))).toHaveText(lines, inner)
  await expect(
    hoursIn(page.getByRole('region', { name: 'Como chegar' })),
  ).toHaveText(
    lines.map((line) => line.replace(/^(\D+?) (?=\d|Encerrado)/, '$1: ')),
    inner,
  )
}

test('a change of hours shows in the footer and on prices and contacts', async ({
  page,
  context,
}) => {
  const site = await context.newPage()
  await site.goto('/precos-e-contactos')
  await expectPublicHours(site, [
    'Segunda a sexta 09:00–13:00 e 14:30–19:30',
    'Sábado 09:00–13:00',
    'Domingo Encerrado',
  ])
  await site
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Início' })
    .click()
  await expect(site).toHaveURL('/')

  await openHours(page)
  await press(page, 'Adicionar período de domingo')
  await press(page, 'Guardar horário')
  await expect(page.getByText('Horário guardado.')).toBeVisible()

  await site
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Preços e contactos' })
    .click()

  await expectPublicHours(site, [
    'Segunda a sexta 09:00–13:00 e 14:30–19:30',
    'Sábado e domingo 09:00–13:00',
  ])
})

test('a new period opens a closed day online', async ({ page }) => {
  const day = firstSundayWithoutAbsence()
  const choices = {
    serviceId: findServiceId(sessionServiceName),
    physiotherapistChoice: joanaId,
  }
  await openDayList(page, choices)
  await expect(linkToDay(page, day)).toHaveCount(0)

  await openHours(page)
  await press(page, 'Adicionar período de domingo')
  await press(page, 'Guardar horário')

  await expect(page.getByText('Horário guardado.')).toBeVisible()
  expect(readHours(joanaId)).toContainEqual({
    weekday: sunday,
    starts_at: '09:00',
    ends_at: '13:00',
  })

  await openDayList(page, choices)
  await expect(linkToDay(page, day)).toHaveCount(1)
})
