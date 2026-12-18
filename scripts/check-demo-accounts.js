import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'
import { demoAccounts } from '../src/lib/demoAccounts.js'

const localHostnames = ['127.0.0.1', 'localhost']

const ordinaryAccount = {
  email: 'conta.normal@example.com',
  password: 'tempo-conta-normal',
}

const newPassword = 'tempo-outra-palavra-passe'

function readEnvironment() {
  const names = [
    'SUPABASE_URL',
    'SUPABASE_PUBLISHABLE_KEY',
    'SUPABASE_SECRET_KEY',
  ]
  const missing = names.filter((name) => !process.env[name])
  if (missing.length > 0) {
    throw new Error(`missing environment variables: ${missing.join(', ')}`)
  }
  const url = process.env.SUPABASE_URL
  if (!localHostnames.includes(new URL(url).hostname)) {
    throw new Error('this check changes accounts, so it only runs locally')
  }
  return {
    url,
    publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
    secretKey: process.env.SUPABASE_SECRET_KEY,
  }
}

function createSessionlessClient(url, key) {
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

function buildAccountChanges(account) {
  return [
    { name: 'password', attributes: { password: newPassword } },
    { name: 'email', attributes: { email: `nova.${account.email}` } },
    { name: 'user metadata', attributes: { data: { note: 'a' } } },
  ]
}

async function signIn({ url, publishableKey }, { email, password }) {
  const visitor = createSessionlessClient(url, publishableKey)
  const { data, error } = await visitor.auth.signInWithPassword({
    email,
    password,
  })
  assert.equal(error, null, `${email} could not sign in: ${error?.message}`)
  return { visitor, user: data.user }
}

async function signOut(visitor) {
  const { error } = await visitor.auth.signOut({ scope: 'local' })
  assert.equal(error, null, `sign-out failed: ${error?.message}`)
}

async function checkDemoAccount(environment, account) {
  const { visitor } = await signIn(environment, account)

  for (const { name, attributes } of buildAccountChanges(account)) {
    const { error } = await visitor.auth.updateUser(attributes)
    assert.ok(error, `${account.email} accepted a new ${name}`)
    assert.equal(
      error.status,
      500,
      `${account.email}, ${name}: not the database refusal: ${error.message}`,
    )
    process.stdout.write(`${account.email}: new ${name} refused\n`)
  }

  const { error: refreshError } = await visitor.auth.refreshSession()
  assert.equal(refreshError, null, `refresh failed: ${refreshError?.message}`)
  await signOut(visitor)

  const { visitor: nextVisitor, user } = await signIn(environment, account)
  assert.equal(user.email, account.email)
  assert.ok(!user.new_email, `${account.email} has a pending email change`)
  assert.equal(user.user_metadata.note, undefined)
  await signOut(nextVisitor)
  process.stdout.write(
    `${account.email}: token refreshed, signed out and in again with the original password\n`,
  )
}

async function changeOrdinaryAccount(environment) {
  const { visitor } = await signIn(environment, ordinaryAccount)

  for (const { name, attributes } of buildAccountChanges(ordinaryAccount)) {
    const { error } = await visitor.auth.updateUser(attributes)
    assert.equal(
      error,
      null,
      `${ordinaryAccount.email} could not change its ${name}: ${error?.message}`,
    )
    process.stdout.write(`${ordinaryAccount.email}: new ${name} accepted\n`)
  }

  const { user } = await signIn(environment, {
    email: ordinaryAccount.email,
    password: newPassword,
  })
  assert.equal(user.new_email, `nova.${ordinaryAccount.email}`)
}

async function deleteUser(admin, userId) {
  const { error } = await admin.deleteUser(userId)
  if (error) throw error
}

async function checkOrdinaryAccount(environment) {
  const { admin } = createSessionlessClient(
    environment.url,
    environment.secretKey,
  ).auth
  const { data, error } = await admin.createUser({
    ...ordinaryAccount,
    email_confirm: true,
  })
  if (error) throw error

  try {
    await changeOrdinaryAccount(environment)
  } finally {
    await deleteUser(admin, data.user.id)
  }
}

async function main() {
  const environment = readEnvironment()
  for (const account of Object.values(demoAccounts)) {
    await checkDemoAccount(environment, account)
  }
  await checkOrdinaryAccount(environment)
}

try {
  await main()
} catch (error) {
  process.stderr.write(`Demo account check failed: ${error.message}\n`)
  process.exit(1)
}
