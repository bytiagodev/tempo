import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import { selectRows } from './support/database.js'
import {
  createVisitorClient,
  signInThroughApi,
} from './support/backofficeApi.js'

const insufficientPrivilege = '42501'

function readTable(table) {
  return selectRows(`select * from public.${table} order by id`)
}

function readProtectedTables() {
  return {
    services: readTable('services'),
    working_hours: readTable('working_hours'),
    time_off: readTable('time_off'),
  }
}

async function expectRefused(writes) {
  for (const write of writes) {
    const { error } = await write
    expect(error?.code).toBe(insufficientPrivilege)
  }
}

async function expectNoDirectWritesToServices(client) {
  await expectRefused([
    client.from('services').update({ active: false }).not('id', 'is', null),
    client.from('services').update({ name: 'Outro' }).not('id', 'is', null),
    client.from('services').delete().not('id', 'is', null),
    client
      .from('services')
      .insert({ name: 'Outro', duration_minutes: 45, price_cents: 3500 }),
  ])
}

async function expectNoDirectWritesToTimeOff(client) {
  await expectRefused([
    client.from('time_off').update({ reason: 'Outro' }).not('id', 'is', null),
    client.from('time_off').delete().not('id', 'is', null),
    client.from('time_off').insert({
      starts_at: '2030-09-01T08:00:00Z',
      ends_at: '2030-09-01T12:00:00Z',
    }),
  ])
}

async function expectNoDirectWritesToWorkingHours(client) {
  await expectRefused([
    client
      .from('working_hours')
      .update({ ends_at: '23:00' })
      .not('id', 'is', null),
    client.from('working_hours').delete().not('id', 'is', null),
    client
      .from('working_hours')
      .insert({ weekday: 6, starts_at: '09:00', ends_at: '10:00' }),
  ])
}

test('reception cannot change the services, the working hours or time off', async () => {
  const before = readProtectedTables()
  const reception = await signInThroughApi(demoAccounts.reception)

  await expectNoDirectWritesToServices(reception)
  await expectNoDirectWritesToWorkingHours(reception)
  await expectNoDirectWritesToTimeOff(reception)

  expect(readProtectedTables()).toEqual(before)
})

test('not even the admin writes the services, the working hours or time off directly', async () => {
  const before = readProtectedTables()
  const admin = await signInThroughApi(demoAccounts.admin)

  await expectNoDirectWritesToServices(admin)
  await expectNoDirectWritesToWorkingHours(admin)
  await expectNoDirectWritesToTimeOff(admin)

  expect(readProtectedTables()).toEqual(before)
})

test('a signed-out visitor reads no patients, appointments or staff', async () => {
  const visitor = createVisitorClient()
  const { data: publicServices, error: servicesError } = await visitor
    .from('services')
    .select('id')
  expect(servicesError).toBeNull()
  expect(publicServices).not.toEqual([])

  for (const table of ['patients', 'appointments', 'staff']) {
    const { data } = await visitor.from(table).select('*')
    expect(data ?? [], `${table} read by a signed-out visitor`).toEqual([])
  }
})
