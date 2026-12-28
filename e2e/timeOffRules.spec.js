import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import { addDaysToLisbonDay, lisbonDayOf } from '../src/lib/time.js'
import {
  createVisitorClient,
  signInThroughApi,
} from './support/backofficeApi.js'
import { bookThroughApi } from './support/bookingApi.js'
import { inventPatient, referencePattern } from './support/bookingSite.js'
import {
  collideTimeOffSaves,
  findAppointmentOf,
  findPhysiotherapistId,
  saveWhileBookingIsUnderWay,
  setAppointmentStatus,
  writeWhileAbsenceIsBeingSaved,
} from './support/database.js'
import { findBusyFreeDay } from './support/hoursSite.js'
import { removePatientsNamed } from './support/patientData.js'
import { readTimeOffIds, removeTimeOffExcept } from './support/timeOffData.js'

const namePrefix = 'Ensaio Folga'

let reception
let joanaId
let timeOffBefore

test.beforeAll(async () => {
  reception = await signInThroughApi(demoAccounts.reception)
})

test.beforeEach(() => {
  joanaId = findPhysiotherapistId('Joana Sarmento')
  timeOffBefore = readTimeOffIds()
  removePatientsNamed(namePrefix)
})

test.afterEach(() => {
  removeTimeOffExcept(timeOffBefore)
  removePatientsNamed(namePrefix)
})

function add(client, lisbonDay, { id = randomUUID(), confirmed = [] } = {}) {
  return client
    .rpc('add_time_off', {
      new_time_off_id: id,
      target_physiotherapist_id: joanaId,
      first_day: lisbonDay,
      last_day: lisbonDay,
      start_time: null,
      end_time: null,
      absence_reason: 'Outro',
      confirmed_appointment_ids: confirmed,
    })
    .then((reply) => reply)
}

function outcomeOf({ data, error }) {
  if (error) return error.message
  return data.saved ? 'saved' : 'warned'
}

async function affectedIds(lisbonDay) {
  const { data } = await add(reception, lisbonDay)

  return data.saved ? [] : data.affected.map(({ id }) => id)
}

function addedIds() {
  return readTimeOffIds().filter((id) => !timeOffBefore.includes(id))
}

function emptyDayAhead() {
  return addDaysToLisbonDay(lisbonDayOf(new Date()), 40)
}

test('the database refuses time off from a visitor', async () => {
  const visitor = createVisitorClient()

  const added = await add(visitor, emptyDayAhead())
  const removed = await visitor.rpc('remove_time_off', {
    target_time_off_id: timeOffBefore[0],
  })

  expect(added.error?.code).toBe('42501')
  expect(removed.error?.code).toBe('42501')
  expect(readTimeOffIds()).toEqual(timeOffBefore)
})

test('of two identical absences sent at once, one is refused', async () => {
  const day = emptyDayAhead()

  const replies = await collideTimeOffSaves(2, () =>
    Promise.all([add(reception, day), add(reception, day)]),
  )

  expect(replies.map(outcomeOf).sort()).toEqual(['saved', 'time_off_exists'])
  expect(addedIds()).toHaveLength(1)
})

test('the same save sent twice at once adds one absence', async () => {
  const day = emptyDayAhead()
  const id = randomUUID()

  const replies = await collideTimeOffSaves(2, () =>
    Promise.all([add(reception, day, { id }), add(reception, day, { id })]),
  )

  expect(replies.map(outcomeOf)).toEqual(['saved', 'saved'])
  expect(addedIds()).toEqual([id])
})

test('a booking under way is counted by an absence saved over it', async ({
  page,
}) => {
  const { choices, times } = await findBusyFreeDay(page, joanaId)
  const patient = inventPatient(`${namePrefix} Simultaneo`)
  const confirmed = await affectedIds(choices.lisbonDay)
  removeTimeOffExcept(timeOffBefore)

  const [reference, reply] = await saveWhileBookingIsUnderWay(
    () => bookThroughApi({ ...choices, time: times[0] }, patient),
    () => add(reception, choices.lisbonDay, { confirmed }),
  )

  expect(reference).toMatch(referencePattern)
  expect(outcomeOf(reply)).toBe('warned')
  expect(reply.data.affected.map((item) => item.patient_name)).toContain(
    patient.fullName,
  )
  expect(addedIds()).toEqual([])
})

test('a booking that starts while an absence is saved sees it', async ({
  page,
}) => {
  const { choices, times } = await findBusyFreeDay(page, joanaId)
  const patient = inventPatient(`${namePrefix} Atrasado`)
  const confirmed = await affectedIds(choices.lisbonDay)
  removeTimeOffExcept(timeOffBefore)

  const [reply, booking] = await writeWhileAbsenceIsBeingSaved(
    () => add(reception, choices.lisbonDay, { confirmed }),
    () => bookThroughApi({ ...choices, time: times[0] }, patient),
  )

  expect(outcomeOf(reply)).toBe('saved')
  expect(booking).toBe('slot_unavailable')
  expect(findAppointmentOf(patient.fullName)).toBeUndefined()
})

test('a cancellation undone while an absence is saved sees it', async ({
  page,
}) => {
  const { choices, times } = await findBusyFreeDay(page, joanaId)
  const patient = inventPatient(`${namePrefix} Anulado`)
  expect(await bookThroughApi({ ...choices, time: times[0] }, patient)).toMatch(
    referencePattern,
  )
  setAppointmentStatus(patient.fullName, 'cancelada')
  const { id } = findAppointmentOf(patient.fullName)
  const confirmed = await affectedIds(choices.lisbonDay)
  removeTimeOffExcept(timeOffBefore)

  const [reply, undo] = await writeWhileAbsenceIsBeingSaved(
    () => add(reception, choices.lisbonDay, { confirmed }),
    () =>
      reception
        .rpc('change_appointment_status', {
          target_appointment_id: id,
          expected_status: 'cancelada',
          new_status: 'confirmada',
        })
        .then((result) => result),
  )

  expect(outcomeOf(reply)).toBe('saved')
  expect(undo.error?.message).toBe('slot_unavailable')
  expect(findAppointmentOf(patient.fullName).status).toBe('cancelada')
})
