import { expect, test } from '@playwright/test'
import { bookThroughApi } from './support/bookingApi.js'
import {
  findFreeTimes,
  inventPatient,
  openDetails,
  referencePattern,
  sendButton,
} from './support/bookingSite.js'
import { collideBookings, findAppointmentsByPhone } from './support/database.js'

const serviceName = 'Sessão de fisioterapia'

test('three bookings at once for one phone give only two', async ({ page }) => {
  const freeTimes = await findFreeTimes(page, serviceName, 3)
  const patient = inventPatient()

  const answers = await collideBookings(freeTimes.length, () =>
    Promise.all(freeTimes.map((freeTime) => bookThroughApi(freeTime, patient))),
  )

  expect(
    answers.filter((answer) => referencePattern.test(answer)),
  ).toHaveLength(2)
  expect(
    answers.filter((answer) => answer === 'too_many_bookings'),
  ).toHaveLength(1)
  expect(findAppointmentsByPhone(patient.phone)).toHaveLength(2)
})

test('a third booking on one phone is refused on the website', async ({
  page,
}) => {
  const [first, second, third] = await findFreeTimes(page, serviceName, 3)
  const patient = inventPatient()

  for (const freeTime of [first, second]) {
    expect(await bookThroughApi(freeTime, patient)).toMatch(referencePattern)
  }

  await openDetails(page, third, patient)
  await sendButton(page).click()

  await expect(page.getByRole('alert')).toContainText(
    'Este telemóvel já tem 2 marcações futuras',
  )
  expect(findAppointmentsByPhone(patient.phone)).toHaveLength(2)
})
