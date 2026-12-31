import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import { addAppointment, removeAgendaData } from './support/agendaData.js'
import { signInThroughApi } from './support/backofficeApi.js'
import { bookThroughApi } from './support/bookingApi.js'
import { inventPatient } from './support/bookingSite.js'
import {
  collideBookings,
  countAppointmentsAt,
  findAppointmentOf,
  findPhysiotherapistId,
  findServiceId,
  selectRows,
} from './support/database.js'

const physiotherapistName = 'Joana Sarmento'
const serviceName = 'Sessão de fisioterapia'
const refusal = 'slot_unavailable'
const patients = {
  first: 'Ensaio Agenda Primeira',
  second: 'Ensaio Agenda Segunda',
  online: 'Ensaio Agenda Da Internet',
}

test.beforeEach(removeAgendaData)
test.afterAll(removeAgendaData)

function findFreeTime() {
  const [freeTime] = selectRows(
    `select
       to_char(candidate, 'YYYY-MM-DD') as "lisbonDay",
       to_char(candidate, 'HH24:MI') as time
     from generate_series(
       (now() at time zone 'Europe/Lisbon')::date + 2,
       (now() at time zone 'Europe/Lisbon')::date + 27,
       interval '30 minutes'
     ) as candidate
     where public.is_bookable_start(
       :'physiotherapist_id', candidate at time zone 'Europe/Lisbon', 45, now()
     )
     order by candidate
     limit 1`,
    { physiotherapist_id: findPhysiotherapistId(physiotherapistName) },
  )
  return freeTime
}

function addCancelled(patientName, phone, { lisbonDay, time }) {
  const [{ end_time: endTime }] = selectRows(
    `select to_char(:'time'::time + interval '45 minutes', 'HH24:MI') as end_time`,
    { time },
  )
  addAppointment({
    patientName,
    phone,
    physiotherapistName,
    lisbonDay,
    startTime: time,
    endTime,
    status: 'cancelada',
  })
}

async function undoCancellation(client, patientName) {
  const { error } = await client.rpc('change_appointment_status', {
    target_appointment_id: findAppointmentOf(patientName).id,
    expected_status: 'cancelada',
    new_status: 'confirmada',
  })
  return error ? error.message : 'changed'
}

test('undoing a cancellation while the time is booked online ends with one of them', async () => {
  const freeTime = findFreeTime()
  const onlinePatient = inventPatient(patients.online)
  addCancelled(patients.first, '910000001', freeTime)
  const reception = await signInThroughApi(demoAccounts.reception)

  const [undone, booked] = await collideBookings(2, () =>
    Promise.all([
      undoCancellation(reception, patients.first),
      bookThroughApi(
        {
          serviceId: findServiceId(serviceName),
          physiotherapistChoice: findPhysiotherapistId(physiotherapistName),
          ...freeTime,
        },
        onlinePatient,
      ),
    ]),
  )

  if (undone === 'changed') expect(booked).toBe(refusal)
  else {
    expect(undone).toBe(refusal)
    expect(booked).toMatch(/^TP-/)
  }
  expect(countAppointmentsAt(freeTime, { physiotherapistName })).toBe(1)
})

test('undoing two cancellations of the same time at once brings back only one', async () => {
  const freeTime = findFreeTime()
  addCancelled(patients.first, '910000001', freeTime)
  addCancelled(patients.second, '910000002', freeTime)
  const reception = await signInThroughApi(demoAccounts.reception)
  const admin = await signInThroughApi(demoAccounts.admin)

  const outcomes = await collideBookings(2, () =>
    Promise.all([
      undoCancellation(reception, patients.first),
      undoCancellation(admin, patients.second),
    ]),
  )

  expect(outcomes.toSorted()).toEqual(['changed', refusal])
  expect(countAppointmentsAt(freeTime, { physiotherapistName })).toBe(1)
})

test('no staff account can go around the rules with a direct update', async () => {
  addCancelled(patients.first, '910000001', findFreeTime())

  for (const account of [demoAccounts.admin, demoAccounts.reception]) {
    const client = await signInThroughApi(account)
    const { error } = await client
      .from('appointments')
      .update({ status: 'concluida' })
      .eq('id', findAppointmentOf(patients.first).id)

    expect(error?.code).toBe('42501')
  }
  expect(findAppointmentOf(patients.first).status).toBe('cancelada')
})
