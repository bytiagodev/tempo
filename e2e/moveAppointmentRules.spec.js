import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import { addAppointment, removeAgendaData } from './support/agendaData.js'
import {
  createVisitorClient,
  signInThroughApi,
} from './support/backofficeApi.js'
import { bookThroughApi } from './support/bookingApi.js'
import {
  collideBookings,
  countAppointmentsAt,
  findPhysiotherapistId,
  findServiceId,
  selectRows,
} from './support/database.js'
import {
  endOfSession,
  findDeskDay,
  sessionName,
  startOf,
} from './support/deskBooking.js'

const joana = 'Joana Sarmento'
const duarte = 'Duarte Meireles'
const taken = 'slot_unavailable'
const first = { fullName: 'Ensaio Agenda Primeira', phone: '966000401' }
const second = { fullName: 'Ensaio Agenda Segunda', phone: '966000402' }
const farDay = '2031-03-18'

let admin
let reception

test.beforeAll(async () => {
  admin = await signInThroughApi(demoAccounts.admin)
  reception = await signInThroughApi(demoAccounts.reception)
})
test.beforeEach(removeAgendaData)
test.afterAll(removeAgendaData)

function add(
  { fullName, phone },
  { lisbonDay = farDay, time = '10:00' },
  { physiotherapistName = joana, status = 'confirmada' } = {},
) {
  addAppointment({
    patientName: fullName,
    phone,
    physiotherapistName,
    lisbonDay,
    startTime: time,
    endTime: endOfSession(time),
    status,
  })
}

function stored({ fullName }) {
  const [appointment] = selectRows(
    `select
       appointments.id,
       appointments.status,
       appointments.starts_at,
       appointments.physiotherapist_id
     from public.appointments
     join public.patients on patients.id = appointments.patient_id
     where patients.full_name = :'patient_name'`,
    { patient_name: fullName },
  )

  return appointment
}

function moveCall(appointment, freeTime, physiotherapistName = joana) {
  return {
    target_appointment_id: appointment.id,
    expected_start: appointment.starts_at,
    expected_physiotherapist_id: appointment.physiotherapist_id,
    new_start: startOf(freeTime),
    requested_physiotherapist_id: findPhysiotherapistId(physiotherapistName),
  }
}

async function send(client, call) {
  const { error } = await client.rpc('move_appointment', call)

  return error ? error.message : 'moved'
}

async function change(client, appointment, expectedStatus, newStatus) {
  const { error } = await client.rpc('change_appointment_status', {
    target_appointment_id: appointment.id,
    expected_status: expectedStatus,
    new_status: newStatus,
  })

  return error ? error.message : 'changed'
}

async function bookAtDesk(freeTime, physiotherapistName, patient) {
  const { error } = await reception.rpc('book_from_desk', {
    requested_service_id: findServiceId(sessionName),
    requested_physiotherapist_id: findPhysiotherapistId(physiotherapistName),
    appointment_start: startOf(freeTime),
    existing_patient_id: patient.id ?? null,
    new_patient_full_name: patient.id ? null : patient.fullName,
    new_patient_phone: patient.id ? null : patient.phone,
    new_patient_email: null,
  })

  return error ? error.message : 'booked'
}

function findFreeTime(physiotherapistNames = [joana]) {
  const { lisbonDay, times } = findDeskDay(physiotherapistNames)

  return { lisbonDay, time: times[0] }
}

function findTwoFreeTimes() {
  const { lisbonDay, times } = findDeskDay([joana])
  const minutes = (time) =>
    Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  const [early] = times
  const late = times.find((time) => minutes(time) - minutes(early) >= 45)

  expect(late, 'no two free times apart').toBeDefined()
  return [
    { lisbonDay, time: early },
    { lisbonDay, time: late },
  ]
}

function countAt(freeTime, physiotherapistName = joana) {
  return countAppointmentsAt(freeTime, { physiotherapistName })
}

test('two moves to the same time end with one and a clear refusal', async () => {
  const target = findFreeTime()
  add(first, { time: '10:00' })
  add(second, { time: '11:00' })
  const calls = [
    moveCall(stored(first), target),
    moveCall(stored(second), target),
  ]

  const outcomes = await collideBookings(2, () =>
    Promise.all([send(admin, calls[0]), send(reception, calls[1])]),
  )

  expect(outcomes.toSorted()).toEqual(['moved', taken])
  expect(countAt(target)).toBe(1)
})

test('a move and a desk booking of the same time end with one', async () => {
  const target = findFreeTime()
  add(first, {})
  const call = moveCall(stored(first), target)

  const [moved, booked] = await collideBookings(2, () =>
    Promise.all([send(admin, call), bookAtDesk(target, joana, second)]),
  )

  if (moved === 'moved') expect(booked).toBe(taken)
  else expect([moved, booked]).toEqual([taken, 'booked'])
  expect(countAt(target)).toBe(1)
})

test('a move and an online booking of the same time end with one', async () => {
  const { lisbonDay, times } = findDeskDay([joana])
  const target = {
    lisbonDay,
    time: times.find((time) => /:[03]0$/.test(time)),
  }
  add(first, {})
  const call = moveCall(stored(first), target)

  const [moved, booked] = await collideBookings(2, () =>
    Promise.all([
      send(reception, call),
      bookThroughApi(
        {
          serviceId: findServiceId(sessionName),
          physiotherapistChoice: findPhysiotherapistId(joana),
          ...target,
        },
        second,
      ),
    ]),
  )

  if (moved === 'moved') expect(booked).toBe(taken)
  else {
    expect(moved).toBe(taken)
    expect(booked).toMatch(/^TP-/)
  }
  expect(countAt(target)).toBe(1)
})

test('a move and an undone cancellation of the same time end with one', async () => {
  const target = findFreeTime()
  add(first, {})
  add(second, target, { status: 'cancelada' })
  const call = moveCall(stored(first), target)
  const cancelled = stored(second)

  const outcomes = await collideBookings(2, () =>
    Promise.all([
      send(reception, call),
      change(admin, cancelled, 'cancelada', 'confirmada'),
    ]),
  )

  expect(outcomes.filter((outcome) => outcome === taken)).toHaveLength(1)
  expect(countAt(target)).toBe(1)
})

test('two appointments swapping times are both refused', async () => {
  const [early, late] = findTwoFreeTimes()
  add(first, early)
  add(second, late)
  const calls = [moveCall(stored(first), late), moveCall(stored(second), early)]

  const outcomes = await collideBookings(2, () =>
    Promise.all([send(admin, calls[0]), send(reception, calls[1])]),
  )

  expect(outcomes).toEqual([taken, taken])
  expect([countAt(early), countAt(late)]).toEqual([1, 1])
})

test('two appointments swapping physiotherapists are both refused', async () => {
  const freeTime = findFreeTime([joana, duarte])
  add(first, freeTime)
  add(second, freeTime, { physiotherapistName: duarte })
  const calls = [
    moveCall(stored(first), freeTime, duarte),
    moveCall(stored(second), freeTime, joana),
  ]

  const outcomes = await collideBookings(2, () =>
    Promise.all([send(admin, calls[0]), send(reception, calls[1])]),
  )

  expect(outcomes).toEqual([taken, taken])
  expect([countAt(freeTime), countAt(freeTime, duarte)]).toEqual([1, 1])
})

test('two moves of the same appointment end with one', async () => {
  const [early, late] = findTwoFreeTimes()
  add(first, {})
  const appointment = stored(first)
  const calls = [moveCall(appointment, early), moveCall(appointment, late)]

  const outcomes = await collideBookings(2, () =>
    Promise.all([send(admin, calls[0]), send(reception, calls[1])]),
  )

  expect(outcomes.toSorted()).toEqual(['appointment_changed', 'moved'])
  expect(countAt(early) + countAt(late)).toBe(1)
})

test('a move and a cancellation of the same appointment leave it cancelled', async () => {
  const target = findFreeTime()
  add(first, {})
  const appointment = stored(first)
  const call = moveCall(appointment, target)

  const [moved, cancelled] = await collideBookings(2, () =>
    Promise.all([
      send(admin, call),
      change(reception, appointment, 'confirmada', 'cancelada'),
    ]),
  )

  expect(['moved', 'status_changed']).toContain(moved)
  expect(cancelled).toBe('changed')
  expect(stored(first).status).toBe('cancelada')
})

test('two cancellations of the same appointment end with one', async () => {
  add(first, {})
  const appointment = stored(first)

  const outcomes = await collideBookings(2, () =>
    Promise.all(
      [admin, reception].map((client) =>
        change(client, appointment, 'confirmada', 'cancelada'),
      ),
    ),
  )

  expect(outcomes.toSorted()).toEqual(['changed', 'status_changed'])
  expect(stored(first).status).toBe('cancelada')
})

test('a move and a desk booking for the same patient never overlap them', async () => {
  const target = findFreeTime([joana, duarte])
  add(first, {})
  const call = moveCall(stored(first), target)
  const [{ id }] = selectRows(
    `select id from public.patients where phone = :'phone'`,
    { phone: first.phone },
  )

  const outcomes = await collideBookings(2, () =>
    Promise.all([send(admin, call), bookAtDesk(target, duarte, { id })]),
  )

  expect(
    outcomes.filter((outcome) => outcome === 'patient_already_booked'),
  ).toHaveLength(1)
  expect(countAt(target) + countAt(target, duarte)).toBe(1)
})

test('nobody without a staff account can move an appointment', async () => {
  const target = findFreeTime()
  add(first, {})
  const before = stored(first)

  const { error } = await createVisitorClient().rpc(
    'move_appointment',
    moveCall(before, target),
  )

  expect(error?.code).toBe('42501')
  expect(stored(first)).toEqual(before)
})
