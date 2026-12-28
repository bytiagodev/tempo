import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import { selectRows } from './support/database.js'
import {
  createVisitorClient,
  signInThroughApi,
} from './support/backofficeApi.js'

const noRowsAffected = []
const insufficientPrivilege = '42501'

function readTable(table) {
  return selectRows(`select * from public.${table} order by id`)
}

function readProtectedTables() {
  return {
    services: readTable('services'),
    working_hours: readTable('working_hours'),
  }
}

async function expectNoDirectWritesToWorkingHours(client) {
  const writes = [
    client
      .from('working_hours')
      .update({ ends_at: '23:00' })
      .not('id', 'is', null),
    client.from('working_hours').delete().not('id', 'is', null),
    client
      .from('working_hours')
      .insert({ weekday: 6, starts_at: '09:00', ends_at: '10:00' }),
  ]

  for (const write of writes) {
    const { error } = await write
    expect(error?.code).toBe(insufficientPrivilege)
  }
}

test('reception cannot change the services or the working hours', async () => {
  const before = readProtectedTables()
  const reception = await signInThroughApi(demoAccounts.reception)

  const { data: changedServices, error: serviceError } = await reception
    .from('services')
    .update({ active: false })
    .not('id', 'is', null)
    .select('id')
  expect(serviceError).toBeNull()
  expect(changedServices).toEqual(noRowsAffected)

  await expectNoDirectWritesToWorkingHours(reception)

  expect(readProtectedTables()).toEqual(before)
})

test('not even the admin writes the working hours directly', async () => {
  const before = readProtectedTables()
  const admin = await signInThroughApi(demoAccounts.admin)

  await expectNoDirectWritesToWorkingHours(admin)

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
