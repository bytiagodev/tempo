import { expect, test } from '@playwright/test'
import {
  findFreeTimes,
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
} from './support/database.js'

const bookingRequests = '**/rest/v1/rpc/book_appointment'
const rounds = 3

async function openVisitor(browser) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const heldRequests = []

  await page.route(bookingRequests, (route) => {
    heldRequests.push(route)
  })

  return { context, page, heldRequests }
}

test('two visitors sending the same time at once get one booking', async ({
  browser,
  page,
}) => {
  test.setTimeout(60_000)
  const freeTimes = await findFreeTimes(page, 'Avaliação inicial', rounds, {
    minimumTimesPerDay: 2,
  })
  const visitors = [await openVisitor(browser), await openVisitor(browser)]

  for (const freeTime of freeTimes) {
    const patients = [
      inventPatient('Primeira Visitante'),
      inventPatient('Segundo Visitante'),
    ]

    for (const [position, visitor] of visitors.entries()) {
      visitor.heldRequests.length = 0
      await openDetails(visitor.page, freeTime, patients[position])
      await sendButton(visitor.page).click()
      await expect.poll(() => visitor.heldRequests.length).toBe(1)
    }

    await collideBookings(visitors.length, () =>
      Promise.all(
        visitors.map(({ heldRequests }) => heldRequests[0].continue()),
      ),
    )

    const endings = await Promise.all(
      visitors.map(({ page: visitorPage }) =>
        visitorPage
          .getByRole('heading', { name: /^(Consulta marcada|Escolha a hora)$/ })
          .innerText(),
      ),
    )
    expect(endings.toSorted()).toEqual(['Consulta marcada', 'Escolha a hora'])
    expect(
      countAppointmentsAt(freeTime, { physiotherapistName: 'Joana Sarmento' }),
    ).toBe(1)
    expect(
      patients.flatMap(({ phone }) => findAppointmentsByPhone(phone)),
    ).toHaveLength(1)

    const loser = endings.indexOf('Escolha a hora')
    const loserPage = visitors[loser].page
    await expect(
      stepHeading(loserPage, 'Escolha a hora'),
    ).toHaveAccessibleDescription(new RegExp(takenTimeMessage))
    await expect(
      loserPage.getByRole('link', { name: freeTime.time, exact: true }),
    ).toHaveCount(0)

    await timeLinks(loserPage).first().click()
    await expect(nameField(loserPage)).toHaveValue(patients[loser].fullName)
    await expect(phoneField(loserPage)).toHaveValue(patients[loser].phone)
  }

  await Promise.all(visitors.map(({ context }) => context.close()))
})
