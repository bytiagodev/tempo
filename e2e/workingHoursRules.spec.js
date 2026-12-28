import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import { lisbonWeekday } from '../src/lib/time.js'
import {
  createVisitorClient,
  signInThroughApi,
} from './support/backofficeApi.js'
import { bookThroughApi } from './support/bookingApi.js'
import { inventPatient, referencePattern } from './support/bookingSite.js'
import {
  collideHoursSaves,
  findPhysiotherapistId,
  saveWhileBookingIsUnderWay,
  writeWhileHoursAreBeingSaved,
} from './support/database.js'
import { findBusyFreeDay } from './support/hoursSite.js'
import { removePatientsNamed } from './support/patientData.js'
import { readHours, restoreHours } from './support/workingHoursData.js'

const namePrefix = 'Ensaio Turnos'
const sunday = 7

let admin
let joanaId
let originalHours

test.beforeAll(async () => {
  admin = await signInThroughApi(demoAccounts.admin)
})

test.beforeEach(() => {
  joanaId = findPhysiotherapistId('Joana Sarmento')
  originalHours = readHours(joanaId)
  removePatientsNamed(namePrefix)
})

test.afterEach(() => {
  restoreHours(joanaId, originalHours)
  removePatientsNamed(namePrefix)
})

function save(client, newPeriods, confirmed = []) {
  return client.rpc('save_working_hours', {
    target_physiotherapist_id: joanaId,
    known_periods: originalHours,
    new_periods: newPeriods,
    confirmed_appointment_ids: confirmed,
  })
}

async function affectedIds(newPeriods) {
  const { data } = await save(admin, newPeriods)
  restoreHours(joanaId, originalHours)
  return (data.affected ?? []).map(({ id }) => id)
}

function withoutWeekdayOf(lisbonDay) {
  return originalHours.filter(
    ({ weekday }) => weekday !== lisbonWeekday(lisbonDay),
  )
}

function withSundayPeriod(start, end) {
  return [...originalHours, { weekday: sunday, starts_at: start, ends_at: end }]
}

function outcomeOf({ data, error }) {
  if (error) return error.message
  return data.saved ? 'saved' : 'warned'
}

test('the database refuses hours from reception and from a visitor', async () => {
  const reception = await signInThroughApi(demoAccounts.reception)
  const newPeriods = withSundayPeriod('09:00', '10:00')

  expect(outcomeOf(await save(reception, newPeriods))).toBe('admin_only')
  const { error } = await save(createVisitorClient(), newPeriods)
  expect(error?.code).toBe('42501')
  expect(readHours(joanaId)).toEqual(originalHours)
})

test('of two saves at once, one is told that the hours changed', async () => {
  const replies = await collideHoursSaves(2, () =>
    Promise.all([
      save(admin, withSundayPeriod('09:00', '10:00')),
      save(admin, withSundayPeriod('11:00', '12:00')),
    ]),
  )

  expect(replies.map(outcomeOf).sort()).toEqual(['hours_changed', 'saved'])
  expect(readHours(joanaId)).toHaveLength(originalHours.length + 1)
})

test('a booking under way is counted by a save that would leave it outside', async ({
  page,
}) => {
  const { choices, times } = await findBusyFreeDay(page, joanaId)
  const patient = inventPatient(`${namePrefix} Simultaneo`)
  const withoutThatDay = withoutWeekdayOf(choices.lisbonDay)

  const [reference, reply] = await saveWhileBookingIsUnderWay(
    () => bookThroughApi({ ...choices, time: times[0] }, patient),
    () => save(admin, withoutThatDay).then((result) => result),
  )

  expect(reference).toMatch(referencePattern)
  expect(outcomeOf(reply)).toBe('warned')
  expect(reply.data.affected.map((item) => item.patient_name)).toContain(
    patient.fullName,
  )
  expect(readHours(joanaId)).toEqual(originalHours)
})

test('a booking that starts while hours are saved reads the new ones', async ({
  page,
}) => {
  const { choices, times } = await findBusyFreeDay(page, joanaId)
  const patient = inventPatient(`${namePrefix} Atrasado`)
  const withoutThatDay = withoutWeekdayOf(choices.lisbonDay)
  const confirmed = await affectedIds(withoutThatDay)

  const [reply, booking] = await writeWhileHoursAreBeingSaved(
    () => save(admin, withoutThatDay, confirmed).then((result) => result),
    () => bookThroughApi({ ...choices, time: times[0] }, patient),
  )

  expect(outcomeOf(reply)).toBe('saved')
  expect(booking).toBe('slot_unavailable')
})
