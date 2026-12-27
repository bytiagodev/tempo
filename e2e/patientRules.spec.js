import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import {
  createVisitorClient,
  signInThroughApi,
} from './support/backofficeApi.js'
import { bookThroughApi } from './support/bookingApi.js'
import {
  collidePatientWrites,
  findPhysiotherapistId,
  findServiceId,
} from './support/database.js'
import { findDeskDay, sessionName, startOf } from './support/deskBooking.js'
import {
  addPatient,
  findPatientsByPhone,
  removePatientsNamed,
} from './support/patientData.js'

const namePrefix = 'Ensaio Regras'
const joana = 'Joana Sarmento'
const first = { fullName: `${namePrefix} Primeira`, phone: '936000501' }
const second = { fullName: `${namePrefix} Segunda`, phone: '936000502' }
const wanted = { fullName: `${namePrefix} Disputada`, phone: '936000503' }

let admin
let reception

test.beforeAll(async () => {
  admin = await signInThroughApi(demoAccounts.admin)
  reception = await signInThroughApi(demoAccounts.reception)
})
test.beforeEach(() => removePatientsNamed(namePrefix))
test.afterAll(() => removePatientsNamed(namePrefix))

function knownAs({ full_name, phone, email, nif, internal_note }) {
  return { full_name, phone, email, nif, internal_note }
}

function detailArguments({ fullName, phone }) {
  return {
    new_full_name: fullName,
    new_phone: phone,
    new_email: null,
    new_nif: null,
    new_internal_note: null,
  }
}

function outcomeOf({ error }) {
  return error ? error.message : 'saved'
}

async function create(client, patient, id = randomUUID()) {
  return outcomeOf(
    await client.rpc('create_patient', {
      new_patient_id: id,
      known_details: [],
      ...detailArguments(patient),
    }),
  )
}

async function update(client, stored, changes) {
  return outcomeOf(
    await client.rpc('update_patient', {
      target_patient_id: stored.id,
      known_details: [knownAs(stored)],
      ...detailArguments(changes),
    }),
  )
}

function storedPatient(patient) {
  addPatient(patient)
  return findPatientsByPhone(patient.phone)[0]
}

function findOnlineTime() {
  const { lisbonDay, times } = findDeskDay([joana])

  return { lisbonDay, time: times.find((time) => /:[03]0$/.test(time)) }
}

test('two edits of the same patient at once save one and refuse the other', async () => {
  const stored = storedPatient(first)

  const outcomes = await collidePatientWrites(2, () =>
    Promise.all([
      update(admin, stored, { ...first, fullName: `${namePrefix} Da Joana` }),
      update(reception, stored, {
        ...first,
        fullName: `${namePrefix} Da Receção`,
      }),
    ]),
  )

  expect(outcomes.toSorted()).toEqual(['patient_changed', 'saved'])
  expect(findPatientsByPhone(first.phone)).toHaveLength(1)
})

test('two new patients with the same name and mobile end with one', async () => {
  const outcomes = await collidePatientWrites(2, () =>
    Promise.all([create(admin, wanted), create(reception, wanted)]),
  )

  expect(outcomes.toSorted()).toEqual(['patient_exists', 'saved'])
  expect(findPatientsByPhone(wanted.phone)).toHaveLength(1)
})

test('the same new patient sent twice at once is saved once, with no refusal', async () => {
  const id = randomUUID()

  const outcomes = await collidePatientWrites(2, () =>
    Promise.all([create(reception, wanted, id), create(reception, wanted, id)]),
  )

  expect(outcomes).toEqual(['saved', 'saved'])
  expect(findPatientsByPhone(wanted.phone)).toHaveLength(1)
})

test('an edit and an online booking of the same new name never make two patients', async () => {
  const stored = storedPatient({ ...first, phone: wanted.phone })
  const freeTime = findOnlineTime()

  const [edited, booked] = await collidePatientWrites(2, () =>
    Promise.all([
      update(reception, stored, wanted),
      bookThroughApi(
        {
          serviceId: findServiceId(sessionName),
          physiotherapistChoice: findPhysiotherapistId(joana),
          ...freeTime,
        },
        wanted,
      ),
    ]),
  )

  expect(booked).toMatch(/^TP-/)
  expect(['saved', 'patient_exists']).toContain(edited)
  const names = findPatientsByPhone(wanted.phone).map(
    (patient) => patient.full_name,
  )
  expect(names.filter((name) => name === wanted.fullName)).toHaveLength(1)
  expect(names).toHaveLength(edited === 'saved' ? 1 : 2)
})

test('an edit and a desk booking that creates the same patient end with one', async () => {
  const stored = storedPatient(second)
  const freeTime = findOnlineTime()

  const [edited, booked] = await collidePatientWrites(2, () =>
    Promise.all([
      update(admin, stored, wanted),
      reception
        .rpc('book_from_desk', {
          requested_service_id: findServiceId(sessionName),
          requested_physiotherapist_id: findPhysiotherapistId(joana),
          appointment_start: startOf(freeTime),
          existing_patient_id: null,
          new_patient_full_name: wanted.fullName,
          new_patient_phone: wanted.phone,
          new_patient_email: null,
        })
        .then(outcomeOf),
    ]),
  )

  expect([edited, booked].toSorted()).toEqual(['patient_exists', 'saved'])
  expect(findPatientsByPhone(wanted.phone)).toHaveLength(1)
})

test('nobody writes a patient around the rules', async () => {
  const stored = storedPatient(first)

  for (const client of [admin, reception]) {
    const inserted = await client
      .from('patients')
      .insert({ full_name: second.fullName, phone: second.phone })
    const updated = await client
      .from('patients')
      .update({ full_name: second.fullName })
      .eq('id', stored.id)

    expect(inserted.error?.code).toBe('42501')
    expect(updated.error?.code).toBe('42501')
  }

  const visitor = createVisitorClient()
  const created = await visitor.rpc('create_patient', {
    new_patient_id: randomUUID(),
    known_details: [],
    ...detailArguments(second),
  })
  const changed = await visitor.rpc('update_patient', {
    target_patient_id: stored.id,
    known_details: [knownAs(stored)],
    ...detailArguments(second),
  })

  expect(created.error?.code).toBe('42501')
  expect(changed.error?.code).toBe('42501')
  expect(findPatientsByPhone(first.phone)).toEqual([stored])
  expect(findPatientsByPhone(second.phone)).toEqual([])
})
