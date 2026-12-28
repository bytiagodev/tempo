import { expect, test } from '@playwright/test'
import { demoAccounts } from '../src/lib/demoAccounts.js'
import {
  createVisitorClient,
  signInThroughApi,
} from './support/backofficeApi.js'
import { collideServiceSaves } from './support/database.js'
import { readServices, restoreServices } from './support/serviceData.js'

let admin
let originalServices

test.beforeAll(async () => {
  admin = await signInThroughApi(demoAccounts.admin)
})

test.beforeEach(() => {
  originalServices = readServices()
})

test.afterEach(() => {
  restoreServices(originalServices)
})

function save(client, service, changes) {
  const saved = { ...service, ...changes }

  return client
    .rpc('save_service', {
      target_service_id: service.id,
      known_price_cents: service.price_cents,
      known_duration_minutes: service.duration_minutes,
      known_active: service.active,
      new_price_cents: saved.price_cents,
      new_duration_minutes: saved.duration_minutes,
      new_active: saved.active,
    })
    .then((reply) => reply)
}

function outcomeOf({ error }) {
  return error ? error.message : 'saved'
}

test('the database refuses a service save from reception and a visitor', async () => {
  const [assessment] = originalServices
  const reception = await signInThroughApi(demoAccounts.reception)

  for (const client of [reception, createVisitorClient()]) {
    const reply = await save(client, assessment, { price_cents: 100 })

    expect(reply.error?.code).toBe('42501')
  }
  expect(readServices()).toEqual(originalServices)
})

test('of two saves of one service sent at once, one is refused', async () => {
  const [assessment] = originalServices

  const replies = await collideServiceSaves(2, () =>
    Promise.all([
      save(admin, assessment, { price_cents: 5000 }),
      save(admin, assessment, { price_cents: 6000 }),
    ]),
  )

  expect(replies.map(outcomeOf).sort()).toEqual(['saved', 'service_changed'])
  expect([5000, 6000]).toContain(readServices()[0].price_cents)
})

test('turning off the last two bookable services at once leaves one', async () => {
  const [assessment, session] = originalServices

  const replies = await collideServiceSaves(2, () =>
    Promise.all([
      save(admin, assessment, { active: false }),
      save(admin, session, { active: false }),
    ]),
  )

  expect(replies.map(outcomeOf).sort()).toEqual([
    'last_bookable_service',
    'saved',
  ])
  const [first, second] = readServices()
  expect([first.active, second.active].sort()).toEqual([false, true])
})
