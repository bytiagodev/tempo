import { expect, test } from '@playwright/test'
import {
  absenceReason,
  addAgendaData,
  agendaDay,
  agendaPatients,
  dayAfterAgendaDay,
  removeAgendaData,
} from './support/agendaData.js'
import { pageHeading, signInAsDemo } from './support/backofficeSignIn.js'

test.beforeAll(addAgendaData)
test.afterAll(removeAgendaData)

function agendaList(page) {
  return page.getByRole('list', { name: 'Agenda do dia' })
}

function agendaEntry(page, text) {
  return agendaList(page).getByRole('listitem').filter({ hasText: text })
}

function panel(page, name) {
  return page.getByRole('region', { name })
}

async function activate(link, hasTouch) {
  if (hasTouch) await link.tap()
  else await link.click()
}

async function expectAgendaDay(page, lisbonDay) {
  await expect(pageHeading(page, 'Agenda')).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`dia=${lisbonDay}`))
}

async function expectNoSidewaysScroll(page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
}

for (const profile of ['admin', 'reception']) {
  test(`${profile} reads a day, changes it and narrows it to one person`, async ({
    page,
  }) => {
    await signInAsDemo(page, profile)
    await page.goto(`/gestao/agenda?dia=${agendaDay}`)

    const confirmed = agendaEntry(page, agendaPatients.confirmed)
    await expect(confirmed).toContainText('10:00–10:45')
    await expect(confirmed).toContainText('Confirmada')
    await expect(confirmed).toContainText('Sessão de fisioterapia')
    await expect(confirmed).toContainText('Joana Sarmento')
    await expect(agendaEntry(page, agendaPatients.cancelled)).toContainText(
      'Cancelada',
    )
    await expect(agendaEntry(page, absenceReason)).toContainText(
      'Ausente das 14:30 às 19:30',
    )
    await expectNoSidewaysScroll(page)

    await page.getByRole('link', { name: 'Dia seguinte' }).click()
    await expectAgendaDay(page, dayAfterAgendaDay)
    await expect(agendaEntry(page, agendaPatients.confirmed)).toHaveCount(0)

    await page.getByRole('link', { name: 'Dia anterior' }).click()
    await expectAgendaDay(page, agendaDay)

    await page
      .getByRole('navigation', { name: 'Fisioterapeuta' })
      .getByRole('link', { name: 'Duarte Meireles' })
      .click()
    await expect(page).toHaveURL(/fisioterapeuta=/)
    await page.reload()
    await expect(agendaEntry(page, agendaPatients.cancelled)).toBeVisible()
    await expect(agendaEntry(page, agendaPatients.confirmed)).toHaveCount(0)
  })

  test(`${profile} opens a day of the agenda from the Painel`, async ({
    page,
    hasTouch,
  }) => {
    await signInAsDemo(page, profile)

    const todayRow = panel(page, 'Hoje')
      .getByRole('link')
      .filter({ hasText: agendaPatients.today })
    await expect(todayRow).toContainText('Duarte Meireles')
    await activate(todayRow, hasTouch)
    await expect(pageHeading(page, 'Agenda')).toBeVisible()
    await expect(agendaEntry(page, agendaPatients.today)).toBeVisible()

    await page.goBack()
    await panel(page, 'Hoje')
      .getByRole('link')
      .filter({ hasText: agendaPatients.today })
      .press('Enter')
    await expect(agendaEntry(page, agendaPatients.today)).toBeVisible()

    await page.goBack()
    const nextAppointment = panel(page, 'Próxima consulta').getByRole('link')
    const patientName = await nextAppointment
      .getByRole('paragraph')
      .nth(1)
      .innerText()
    await activate(nextAppointment, hasTouch)
    await expect(pageHeading(page, 'Agenda')).toBeVisible()
    await expect(agendaEntry(page, patientName).first()).toBeVisible()
  })
}
