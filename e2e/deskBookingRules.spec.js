import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import { addAppointment, removeAgendaData } from './support/agendaData.js'
import { signInThroughApi } from './support/backofficeApi.js'
import { bookThroughApi } from './support/bookingApi.js'
import {
  collideBookings,
  countAppointmentsAt,
  findAppointmentOf,
  findAppointmentsByPhone,
  findPhysiotherapistId,
  findServiceId,
  selectRows,
} from './support/database.js'
import {
  endOfSession,
  findDeskDay,
  sessionName,
} from './support/deskBooking.js'

const joana = 'Joana Sarmento'
const duarte = 'Duarte Meireles'
const refusal = 'slot_unavailable'
const first = { fullName: 'Ensaio Agenda Primeira', phone: '966000201' }
const second = { fullName: 'Ensaio Agenda Segunda', phone: '966000202' }

let admin
let reception

test.beforeAll(async () => {
  admin = await signInThroughApi(demoAccounts.admin)
  reception = await signInThroughApi(demoAccounts.reception)
})
test.beforeEach(removeAgendaData)
test.afterAll(removeAgendaData)

function findFreeTime(physiotherapistNames) {
  const { lisbonDay, times } = findDeskDay(physiotherapistNames)

  return { lisbonDay, time: times[0] }
}

function startOf({ lisbonDay, time }) {
  const [{ starts_at: startsAt }] = selectRows(
    `select public.lisbon_timestamp(:'day', :'time') as starts_at`,
    { day: lisbonDay, time },
  )
  return startsAt
}

async function bookAtDesk(client, freeTime, physiotherapistName, patient) {
  const { data, error } = await client
    .rpc('book_from_desk', {
      requested_service_id: findServiceId(sessionName),
      requested_physiotherapist_id: physiotherapistName
        ? findPhysiotherapistId(physiotherapistName)
        : null,
      appointment_start: startOf(freeTime),
      existing_patient_id: null,
      new_patient_full_name: patient.fullName,
      new_patient_phone: patient.phone,
      new_patient_email: null,
    })
    .single()

  return error ? error.message : data.reference
}

function expectOneOf(outcomes) {
  expect(outcomes.filter((outcome) => outcome === refusal)).toHaveLength(1)
  expect(outcomes.filter((outcome) => /^TP-/.test(outcome))).toHaveLength(1)
}

test('two bookings of the same time at once end with one and a clear refusal', async () => {
  const freeTime = findFreeTime([joana])

  const outcomes = await collideBookings(2, () =>
    Promise.all([
      bookAtDesk(admin, freeTime, joana, first),
      bookAtDesk(reception, freeTime, joana, second),
    ]),
  )

  expectOneOf(outcomes)
  expect(countAppointmentsAt(freeTime, { physiotherapistName: joana })).toBe(1)
})

test('two bookings at once without a preference go to different physiotherapists', async () => {
  const freeTime = findFreeTime([joana, duarte])

  const outcomes = await collideBookings(2, () =>
    Promise.all([
      bookAtDesk(admin, freeTime, null, first),
      bookAtDesk(reception, freeTime, null, second),
    ]),
  )

  for (const outcome of outcomes) expect(outcome).toMatch(/^TP-/)
  for (const physiotherapistName of [joana, duarte]) {
    expect(countAppointmentsAt(freeTime, { physiotherapistName })).toBe(1)
  }
})

test('the desk and the site booking the same time at once end with one', async () => {
  const { lisbonDay, times } = findDeskDay([joana])
  const freeTime = {
    lisbonDay,
    time: times.find((time) => /:[03]0$/.test(time)),
  }

  const outcomes = await collideBookings(2, () =>
    Promise.all([
      bookAtDesk(reception, freeTime, joana, first),
      bookThroughApi(
        {
          serviceId: findServiceId(sessionName),
          physiotherapistChoice: findPhysiotherapistId(joana),
          ...freeTime,
        },
        second,
      ),
    ]),
  )

  expectOneOf(outcomes)
  expect(countAppointmentsAt(freeTime, { physiotherapistName: joana })).toBe(1)
})

test('undoing a cancellation while the desk books the time ends with one of them', async () => {
  const freeTime = findFreeTime([joana])
  addAppointment({
    patientName: first.fullName,
    phone: first.phone,
    physiotherapistName: joana,
    lisbonDay: freeTime.lisbonDay,
    startTime: freeTime.time,
    endTime: endOfSession(freeTime.time),
    status: 'cancelada',
  })

  const [undone, booked] = await collideBookings(2, () =>
    Promise.all([
      admin
        .rpc('change_appointment_status', {
          target_appointment_id: findAppointmentOf(first.fullName).id,
          expected_status: 'cancelada',
          new_status: 'confirmada',
        })
        .then(({ error }) => error?.message ?? 'changed'),
      bookAtDesk(reception, freeTime, joana, second),
    ]),
  )

  if (undone === 'changed') expect(booked).toBe(refusal)
  else {
    expect(undone).toBe(refusal)
    expect(booked).toMatch(/^TP-/)
  }
  expect(countAppointmentsAt(freeTime, { physiotherapistName: joana })).toBe(1)
})

test('no staff account can go around the rules with a direct insert', async () => {
  const freeTime = findFreeTime([joana])
  addAppointment({
    patientName: first.fullName,
    phone: first.phone,
    physiotherapistName: duarte,
    lisbonDay: '2031-03-18',
    startTime: '11:00',
    endTime: '11:45',
    status: 'confirmada',
  })
  const [{ id: patientId }] = selectRows(
    `select id from public.patients where phone = :'phone'`,
    { phone: first.phone },
  )

  for (const client of [admin, reception]) {
    const { error } = await client.from('appointments').insert({
      patient_id: patientId,
      service_id: findServiceId(sessionName),
      physiotherapist_id: findPhysiotherapistId(joana),
      starts_at: startOf(freeTime),
      ends_at: startOf({
        ...freeTime,
        time: endOfSession(freeTime.time),
      }),
    })

    expect(error?.code).toBe('42501')
  }
  expect(findAppointmentsByPhone(first.phone)).toHaveLength(1)
})
