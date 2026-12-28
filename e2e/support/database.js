import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { expect } from '@playwright/test'
import { readLocalStack } from './localStack.js'

const { databaseUrl } = readLocalStack()

const psqlArguments = [
  databaseUrl,
  '--quiet',
  '--no-align',
  '--tuples-only',
  '--set',
  'ON_ERROR_STOP=1',
]

export function runSql(statements, variables = {}) {
  const variableArguments = Object.entries(variables).flatMap(
    ([name, value]) => ['--set', `${name}=${value}`],
  )

  return execFileSync('psql', [...psqlArguments, ...variableArguments], {
    input: statements,
    encoding: 'utf8',
  }).trim()
}

export function selectRows(query, variables) {
  return JSON.parse(
    runSql(
      `select coalesce(json_agg(result), '[]') from (${query}) as result;`,
      variables,
    ),
  )
}

export function findServiceId(serviceName) {
  const [{ id }] = selectRows(
    `select id from public.services where name = :'service_name'`,
    { service_name: serviceName },
  )
  return id
}

export function findPhysiotherapistId(physiotherapistName) {
  const [{ id }] = selectRows(
    `select id from public.physiotherapists where full_name = :'physiotherapist_name'`,
    { physiotherapist_name: physiotherapistName },
  )
  return id
}

export function setPhysiotherapistActive(physiotherapistName, isActive) {
  runSql(
    `update public.physiotherapists
     set active = :'is_active'::boolean
     where full_name = :'physiotherapist_name';`,
    { physiotherapist_name: physiotherapistName, is_active: isActive },
  )
}

export function findAppointmentsByPhone(phone) {
  return selectRows(
    `select
       appointments.reference,
       appointments.status,
       appointments.source,
       patients.full_name,
       services.name as service_name,
       physiotherapists.full_name as physiotherapist_name,
       to_char(appointments.starts_at at time zone 'Europe/Lisbon', 'YYYY-MM-DD HH24:MI') as lisbon_start,
       extract(epoch from appointments.ends_at - appointments.starts_at)::int / 60 as duration_minutes
     from public.appointments
     join public.patients on patients.id = appointments.patient_id
     join public.services on services.id = appointments.service_id
     join public.physiotherapists
       on physiotherapists.id = appointments.physiotherapist_id
     where patients.phone = :'phone'`,
    { phone },
  )
}

export function findAppointmentOf(patientName) {
  const [appointment] = selectRows(
    `select appointments.id, appointments.status
     from public.appointments
     join public.patients on patients.id = appointments.patient_id
     where patients.full_name = :'patient_name'`,
    { patient_name: patientName },
  )
  return appointment
}

export function setAppointmentStatus(patientName, status) {
  runSql(
    `update public.appointments
     set status = :'status'::public.appointment_status
     from public.patients
     where patients.id = appointments.patient_id
       and patients.full_name = :'patient_name';`,
    { patient_name: patientName, status },
  )
}

export function countAppointmentsAt(
  { lisbonDay, time },
  { physiotherapistName },
) {
  const [{ total }] = selectRows(
    `select count(*) as total
     from public.appointments
     join public.physiotherapists
       on physiotherapists.id = appointments.physiotherapist_id
     where physiotherapists.full_name = :'physiotherapist_name'
       and appointments.status <> 'cancelada'
       and appointments.starts_at = public.lisbon_timestamp(:'day', :'time')`,
    { day: lisbonDay, time, physiotherapist_name: physiotherapistName },
  )
  return total
}

function countBlockedSessions() {
  return Number(
    runSql('select count(distinct pid) from pg_locks where not granted;'),
  )
}

async function blockWritesTo(tableName) {
  const session = spawn('psql', psqlArguments, {
    stdio: ['pipe', 'pipe', 'inherit'],
  })
  session.stdin.write(
    `begin; lock table public.${tableName} in exclusive mode; select 'locked';\n`,
  )
  await once(session.stdout, 'data')

  return async function unblock() {
    session.stdin.end('commit;\n')
    await once(session, 'close')
  }
}

async function collide(tableName, writerCount, sendWrites) {
  const unblock = await blockWritesTo(tableName)
  let responses

  try {
    responses = sendWrites()
    await expect
      .poll(countBlockedSessions, { intervals: [50] })
      .toBe(writerCount)
  } finally {
    await unblock()
  }

  return responses
}

export function collideBookings(bookingCount, sendBookings) {
  return collide('appointments', bookingCount, sendBookings)
}

export function collidePatientWrites(writerCount, sendWrites) {
  return collide('patients', writerCount, sendWrites)
}

export function collideHoursSaves(saveCount, sendSaves) {
  return collide('working_hours', saveCount, sendSaves)
}

function expectBlockedSessions(sessionCount) {
  return expect
    .poll(countBlockedSessions, { intervals: [50] })
    .toBe(sessionCount)
}

async function sendOneAfterTheOther(blockedTable, sendFirst, sendSecond) {
  const unblock = await blockWritesTo(blockedTable)
  let first
  let second

  try {
    first = sendFirst()
    await expectBlockedSessions(1)
    second = sendSecond()
    await expectBlockedSessions(2)
  } finally {
    await unblock()
  }

  return Promise.all([first, second])
}

export function saveWhileBookingIsUnderWay(sendBooking, sendSave) {
  return sendOneAfterTheOther('appointments', sendBooking, sendSave)
}

export function writeWhileHoursAreBeingSaved(sendSave, sendWrite) {
  return sendOneAfterTheOther('working_hours', sendSave, sendWrite)
}

export function writeWhileAbsenceIsBeingSaved(sendSave, sendWrite) {
  return sendOneAfterTheOther('time_off', sendSave, sendWrite)
}

export function collideServiceSaves(saveCount, sendSaves) {
  return collide('services', saveCount, sendSaves)
}

export function collideTimeOffSaves(saveCount, sendSaves) {
  return collide('time_off', saveCount, sendSaves)
}
