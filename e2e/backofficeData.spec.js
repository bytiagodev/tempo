import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import { selectRows } from './support/database.js'
import {
  createVisitorClient,
  signInThroughApi,
} from './support/backofficeApi.js'

const noRowsAffected = []
const rowLevelSecurityViolation = '42501'

function readTable(table) {
  return selectRows(`select * from public.${table} order by id`)
}

function readProtectedTables() {
  return {
    services: readTable('services'),
    working_hours: readTable('working_hours'),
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

  const { data: changedHours, error: hoursError } = await reception
    .from('working_hours')
    .update({ ends_at: '23:00' })
    .not('id', 'is', null)
    .select('id')
  expect(hoursError).toBeNull()
  expect(changedHours).toEqual(noRowsAffected)

  const { data: deletedHours, error: deleteError } = await reception
    .from('working_hours')
    .delete()
    .not('id', 'is', null)
    .select('id')
  expect(deleteError).toBeNull()
  expect(deletedHours).toEqual(noRowsAffected)

  const { error: insertError } = await reception
    .from('working_hours')
    .insert({ weekday: 6, starts_at: '09:00', ends_at: '10:00' })
  expect(insertError?.code).toBe(rowLevelSecurityViolation)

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
