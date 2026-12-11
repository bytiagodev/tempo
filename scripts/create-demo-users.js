import { createClient } from '@supabase/supabase-js'
import { demoAccounts } from '../src/lib/demoAccounts.js'

const usersPerPage = 200

function readEnvironment() {
  const names = ['SUPABASE_URL', 'SUPABASE_SECRET_KEY']
  const missing = names.filter((name) => !process.env[name])
  if (missing.length > 0) {
    process.stderr.write(
      `Missing environment variables: ${missing.join(', ')}\n`,
    )
    process.exit(1)
  }
  return {
    url: process.env.SUPABASE_URL,
    secretKey: process.env.SUPABASE_SECRET_KEY,
  }
}

async function findUserByEmail(adminApi, email) {
  for (let page = 1; ; page += 1) {
    const { data, error } = await adminApi.listUsers({
      page,
      perPage: usersPerPage,
    })
    if (error) throw error
    const match = data.users.find((user) => user.email === email)
    if (match) return match
    if (data.users.length < usersPerPage) return null
  }
}

async function ensureUser(adminApi, account) {
  const existingUser = await findUserByEmail(adminApi, account.email)
  if (existingUser) return { user: existingUser, created: false }

  const { data, error } = await adminApi.createUser({
    email: account.email,
    password: account.password,
    email_confirm: true,
  })
  if (error) throw error
  return { user: data.user, created: true }
}

async function saveStaffRow(client, userId, account) {
  const { error } = await client
    .from('staff')
    .upsert({ id: userId, full_name: account.fullName, role: account.role })
  if (error) throw error
}

async function ensureAccount(client, account) {
  const { user, created } = await ensureUser(client.auth.admin, account)
  await saveStaffRow(client, user.id, account)
  const userState = created ? 'user created' : 'user already there'
  process.stdout.write(
    `${account.email}: ${userState}, staff row saved as ${account.role}\n`,
  )
}

async function main() {
  const { url, secretKey } = readEnvironment()
  const client = createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  for (const account of Object.values(demoAccounts)) {
    await ensureAccount(client, account)
  }
}

try {
  await main()
} catch (error) {
  process.stderr.write(`Could not create the demo users: ${error.message}\n`)
  process.exit(1)
}
