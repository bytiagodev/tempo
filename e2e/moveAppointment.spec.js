import { expect, test } from '@playwright/test'
import { addAppointment, removeAgendaData } from './support/agendaData.js'
import { pageHeading, signInAsDemo } from './support/backofficeSignIn.js'
import {
  findAppointmentOf,
  runSql,
  selectRows,
  setAppointmentStatus,
} from './support/database.js'
import { endOfSession, findDeskDay } from './support/deskBooking.js'

const joana = 'Joana Sarmento'
const duarte = 'Duarte Meireles'
const patient = { fullName: 'Ensaio Agenda Remarcada', phone: '966000301' }
const faster = { fullName: 'Ensaio Agenda Mais Rápida', phone: '966000302' }

test.beforeEach(removeAgendaData)
test.afterAll(removeAgendaData)

function addConfirmed(
  { fullName, phone },
  physiotherapistName,
  lisbonDay,
  time,
) {
  addAppointment({
    patientName: fullName,
    phone,
    physiotherapistName,
    lisbonDay,
    startTime: time,
    endTime: endOfSession(time),
    status: 'confirmada',
  })
}

function addPatientAppointment() {
  const { lisbonDay, times } = findDeskDay([joana])
  addConfirmed(patient, joana, lisbonDay, times[0])

  return { lisbonDay, time: times[0], times }
}

function storedAppointment() {
  const [appointment] = selectRows(
    `select
       appointments.id,
       appointments.reference,
       appointments.source,
       appointments.status,
       physiotherapists.full_name as physiotherapist_name,
       to_char(appointments.starts_at at time zone 'Europe/Lisbon', 'YYYY-MM-DD HH24:MI') as lisbon_start
     from public.appointments
     join public.patients on patients.id = appointments.patient_id
     join public.physiotherapists
       on physiotherapists.id = appointments.physiotherapist_id
     where patients.full_name = :'patient_name'`,
    { patient_name: patient.fullName },
  )

  return appointment
}

function moveStoredAppointment(lisbonDay, time) {
  runSql(
    `update public.appointments
     set
       starts_at = public.lisbon_timestamp(:'day', :'time'),
       ends_at = public.lisbon_timestamp(:'day', :'end_time')
     from public.patients
     where patients.id = appointments.patient_id
       and patients.full_name = :'patient_name';`,
    {
      day: lisbonDay,
      time,
      end_time: endOfSession(time),
      patient_name: patient.fullName,
    },
  )
}

function choice(page, text) {
  return page.locator('label').filter({ hasText: text })
}

function panel(page) {
  return page.getByRole('dialog', { name: patient.fullName })
}

async function openPanel(page, lisbonDay) {
  const { id } = findAppointmentOf(patient.fullName)
  await page.goto(`/gestao/agenda?dia=${lisbonDay}&consulta=${id}`)
  await expect(panel(page)).toBeVisible()
}

async function openMovePage(page, lisbonDay) {
  await openPanel(page, lisbonDay)
  await panel(page).getByRole('link', { name: 'Remarcar' }).click()
  await expect(pageHeading(page, 'Remarcar consulta')).toBeVisible()
  await expect(page.getByLabel('Dia', { exact: true })).toHaveValue(lisbonDay)
}

function confirmMove(page) {
  return page.getByRole('button', { name: 'Remarcar consulta' }).click()
}

async function expectMoved(page, { lisbonDay, time }, physiotherapistName) {
  await expect(panel(page).getByText('Consulta remarcada.')).toBeVisible()
  await expect(panel(page)).toContainText(physiotherapistName)
  await expect(page).toHaveURL(new RegExp(`dia=${lisbonDay}`))
  expect(storedAppointment()).toMatchObject({
    status: 'confirmada',
    physiotherapist_name: physiotherapistName,
    lisbon_start: `${lisbonDay} ${time}`,
  })
}

function recordAddresses(page) {
  const addresses = []
  page.on('request', (request) => addresses.push(request.url()))
  page.on('framenavigated', (frame) => addresses.push(frame.url()))

  return addresses
}

for (const profile of ['admin', 'reception']) {
  test(`${profile} moves an appointment to another day, time and physiotherapist`, async ({
    page,
  }) => {
    const { lisbonDay } = addPatientAppointment()
    const target = findDeskDay([duarte], { after: lisbonDay })
    const targetTime = target.times[1]
    const before = storedAppointment()
    await signInAsDemo(page, profile)
    const addresses = recordAddresses(page)
    await openMovePage(page, lisbonDay)

    await choice(page, duarte).click()
    await page.getByLabel('Dia', { exact: true }).fill(target.lisbonDay)
    await choice(page, targetTime).click()
    await expect(page.getByLabel('Mudança')).toContainText(targetTime)
    await expect(
      page.getByText('A Tempo não avisa o paciente da mudança.'),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: '966 000 301' }),
    ).toHaveAttribute('href', 'tel:+351966000301')
    await confirmMove(page)

    await expectMoved(
      page,
      { lisbonDay: target.lisbonDay, time: targetTime },
      duarte,
    )
    expect(storedAppointment()).toMatchObject({
      id: before.id,
      reference: before.reference,
      source: before.source,
    })
    expect(decodeURIComponent(addresses.join(' '))).not.toMatch(
      /Remarcada|966000301/,
    )
  })

  test(`${profile} cancels an appointment after being asked, and undoes it`, async ({
    page,
  }) => {
    const { lisbonDay } = addPatientAppointment()
    await signInAsDemo(page, profile)
    await openPanel(page, lisbonDay)

    await panel(page).getByRole('button', { name: 'Cancelar consulta' }).click()
    const confirmation = page.getByRole('dialog', {
      name: 'Cancelar consulta?',
    })
    await expect(
      confirmation.getByRole('link', { name: '966 000 301' }),
    ).toBeVisible()
    await confirmation.getByRole('button', { name: 'Fechar' }).click()
    expect(storedAppointment().status).toBe('confirmada')

    await panel(page).getByRole('button', { name: 'Cancelar consulta' }).click()
    await confirmation
      .getByRole('button', { name: 'Cancelar consulta' })
      .click()

    await expect(panel(page).getByText('Consulta cancelada.')).toBeVisible()
    await expect(confirmation).toBeHidden()
    await expect(
      panel(page).getByRole('group', { name: 'Estado da consulta' }),
    ).toBeFocused()
    expect(storedAppointment().status).toBe('cancelada')

    await panel(page)
      .getByRole('button', { name: 'Repor como confirmada' })
      .click()
    await expect(
      panel(page).getByText('Consulta reposta como confirmada.'),
    ).toBeVisible()
    expect(storedAppointment().status).toBe('confirmada')
  })
}

test('15 minutes later, over its own time, is one move', async ({ page }) => {
  const { lisbonDay, times } = findDeskDay([joana])
  const quarterLater = (time) =>
    runSql(
      `select to_char(:'time'::time + interval '15 minutes', 'HH24:MI');`,
      {
        time,
      },
    )
  const time = times.find((candidate) =>
    times.includes(quarterLater(candidate)),
  )
  const later = quarterLater(time)
  addConfirmed(patient, joana, lisbonDay, time)
  await signInAsDemo(page, 'reception')
  await openMovePage(page, lisbonDay)

  await expect(choice(page, time)).toHaveCount(0)
  await choice(page, later).click()
  await confirmMove(page)

  await expectMoved(page, { lisbonDay, time: later }, joana)
})

test('a time taken meanwhile is said, keeps the choices and shows what is left', async ({
  page,
}) => {
  const { lisbonDay } = addPatientAppointment()
  const target = findDeskDay([joana], { after: lisbonDay })
  const [takenTime] = target.times
  const freeTime = target.times.at(-1)
  await signInAsDemo(page, 'reception')
  await openMovePage(page, lisbonDay)
  await page.getByLabel('Dia', { exact: true }).fill(target.lisbonDay)
  await choice(page, takenTime).click()

  addConfirmed(faster, joana, target.lisbonDay, takenTime)
  await confirmMove(page)

  await expect(
    page.getByText('Esta hora acabou de ficar ocupada.'),
  ).toBeVisible()
  await expect(choice(page, takenTime)).toHaveCount(0)
  await expect(page.getByRole('radio', { name: joana })).toBeChecked()
  await expect(page.getByLabel('Dia', { exact: true })).toHaveValue(
    target.lisbonDay,
  )

  await choice(page, freeTime).click()
  await confirmMove(page)
  await expectMoved(
    page,
    { lisbonDay: target.lisbonDay, time: freeTime },
    joana,
  )
})

test('a move made by someone else meanwhile is shown, not overwritten', async ({
  page,
}) => {
  const { lisbonDay, times } = addPatientAppointment()
  const elsewhere = findDeskDay([joana], { after: lisbonDay })
  await signInAsDemo(page, 'reception')
  await openMovePage(page, lisbonDay)
  await choice(page, times.at(-1)).click()

  moveStoredAppointment(elsewhere.lisbonDay, elsewhere.times[0])
  await confirmMove(page)

  await expect(
    page.getByText('Esta consulta foi alterada entretanto.'),
  ).toBeVisible()
  await expect(page.getByLabel('Mudança')).toContainText(elsewhere.times[0])
  expect(storedAppointment().lisbon_start).toBe(
    `${elsewhere.lisbonDay} ${elsewhere.times[0]}`,
  )
})

test('a cancellation made by someone else meanwhile is shown, not undone', async ({
  page,
}) => {
  const { lisbonDay, times } = addPatientAppointment()
  await signInAsDemo(page, 'reception')
  await openMovePage(page, lisbonDay)
  await choice(page, times.at(-1)).click()

  setAppointmentStatus(patient.fullName, 'cancelada')
  await confirmMove(page)

  await expect(
    page.getByText('O estado desta consulta foi alterado entretanto.'),
  ).toBeVisible()
  await expect(page.getByText('Cancelada', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Remarcar consulta' }),
  ).toHaveCount(0)
  await page.getByRole('link', { name: 'Ver a consulta' }).click()
  await expect(panel(page)).toBeVisible()
  expect(storedAppointment().status).toBe('cancelada')
})

test('a lost connection never looks like a move and allows another try', async ({
  page,
  context,
}) => {
  const { lisbonDay, times } = addPatientAppointment()
  const newTime = times.at(-1)
  await signInAsDemo(page, 'reception')
  await openMovePage(page, lisbonDay)
  await choice(page, newTime).click()

  await context.setOffline(true)
  await confirmMove(page)
  await expect(
    page.getByText('Não foi possível remarcar a consulta.'),
  ).toBeVisible()
  await expect(page.getByRole('radio', { name: newTime })).toBeChecked()

  await context.setOffline(false)
  await confirmMove(page)
  await expectMoved(page, { lisbonDay, time: newTime }, joana)
})
