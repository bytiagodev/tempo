import { expect, test } from '@playwright/test'
import {
  findFreeTimes,
  findTimesFreeForAll,
  inventPatient,
  nameField,
  openDetails,
  phoneField,
  sendButton,
  stepHeading,
  takenTimeMessage,
  timeLinks,
} from './support/bookingSite.js'
import {
  collideBookings,
  countAppointmentsAt,
  findAppointmentsByPhone,
  findPhysiotherapistId,
} from './support/database.js'

const bookingRequests = '**/rest/v1/rpc/book_with_physiotherapist'
const serviceName = 'Avaliação inicial'
const physiotherapistNames = ['Duarte Meireles', 'Joana Sarmento']
const timesThatOutlastOneBooking = 3

async function openVisitor(browser) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const heldRequests = []

  await page.route(bookingRequests, (route) => {
    heldRequests.push(route)
  })

  return { context, page, heldRequests }
}

function openVisitors(browser, visitorCount) {
  return Promise.all(
    Array.from({ length: visitorCount }, () => openVisitor(browser)),
  )
}

function closeVisitors(visitors) {
  return Promise.all(visitors.map(({ context }) => context.close()))
}

async function sendAtOnce(visitors, freeTime) {
  const attempts = visitors.map((visitor, position) => ({
    page: visitor.page,
    patient: inventPatient(`Visitante ${'ABC'[position]}`),
  }))

  for (const [position, { page, patient }] of attempts.entries()) {
    const { heldRequests } = visitors[position]
    heldRequests.length = 0
    await openDetails(page, freeTime, patient)
    await sendButton(page).click()
    await expect.poll(() => heldRequests.length).toBe(1)
  }

  await collideBookings(visitors.length, () =>
    Promise.all(visitors.map(({ heldRequests }) => heldRequests[0].continue())),
  )

  return Promise.all(
    attempts.map(async (attempt) => ({
      ...attempt,
      ending: await attempt.page
        .getByRole('heading', { name: /^(Consulta marcada|Escolha a hora)$/ })
        .innerText(),
    })),
  )
}

function splitByEnding(attempts) {
  return {
    winners: attempts.filter(({ ending }) => ending === 'Consulta marcada'),
    losers: attempts.filter(({ ending }) => ending === 'Escolha a hora'),
  }
}

async function expectBookedWith({ page, patient }) {
  const appointments = findAppointmentsByPhone(patient.phone)
  expect(appointments).toHaveLength(1)

  const [{ physiotherapist_name: physiotherapistName }] = appointments
  await expect(
    page
      .getByRole('region', { name: 'A sua consulta' })
      .getByText(physiotherapistName, { exact: true }),
  ).toBeVisible()

  return physiotherapistName
}

async function expectAskedForAnotherTime({ page, patient }, { time }) {
  expect(findAppointmentsByPhone(patient.phone)).toEqual([])
  await expect(stepHeading(page, 'Escolha a hora')).toHaveAccessibleDescription(
    new RegExp(takenTimeMessage),
  )
  await expect(page.getByRole('link', { name: time, exact: true })).toHaveCount(
    0,
  )

  await timeLinks(page).first().click()
  await expect(nameField(page)).toHaveValue(patient.fullName)
  await expect(phoneField(page)).toHaveValue(patient.phone)
}

for (const physiotherapistName of physiotherapistNames) {
  test(`two visitors sending the same time with ${physiotherapistName} at once get one booking`, async ({
    browser,
    page,
  }) => {
    test.setTimeout(60_000)
    const freeTimes = await findFreeTimes(page, serviceName, 3, {
      minimumTimesPerDay: timesThatOutlastOneBooking,
      physiotherapistChoice: findPhysiotherapistId(physiotherapistName),
    })
    const visitors = await openVisitors(browser, 2)

    for (const freeTime of freeTimes) {
      const { winners, losers } = splitByEnding(
        await sendAtOnce(visitors, freeTime),
      )

      expect(winners).toHaveLength(1)
      expect(losers).toHaveLength(1)
      expect(await expectBookedWith(winners[0])).toBe(physiotherapistName)
      expect(countAppointmentsAt(freeTime, { physiotherapistName })).toBe(1)
      await expectAskedForAnotherTime(losers[0], freeTime)
    }

    await closeVisitors(visitors)
  })
}

for (const { visitorCount, refusedCount } of [
  { visitorCount: 2, refusedCount: 0 },
  { visitorCount: 3, refusedCount: 1 },
]) {
  test(`${visitorCount} visitors with no preference sending the same time at once fill both physiotherapists`, async ({
    browser,
    page,
  }) => {
    test.setTimeout(90_000)
    const freeTimes = await findTimesFreeForAll(
      page,
      serviceName,
      physiotherapistNames,
      3,
      { minimumTimesPerDay: timesThatOutlastOneBooking },
    )
    const visitors = await openVisitors(browser, visitorCount)

    for (const freeTime of freeTimes) {
      const { winners, losers } = splitByEnding(
        await sendAtOnce(visitors, freeTime),
      )

      expect(winners).toHaveLength(2)
      expect(losers).toHaveLength(refusedCount)

      const bookedNames = await Promise.all(winners.map(expectBookedWith))
      expect(bookedNames.toSorted()).toEqual(physiotherapistNames)
      for (const physiotherapistName of physiotherapistNames) {
        expect(countAppointmentsAt(freeTime, { physiotherapistName })).toBe(1)
      }
      for (const loser of losers) {
        await expectAskedForAnotherTime(loser, freeTime)
      }
    }

    await closeVisitors(visitors)
  })
}
