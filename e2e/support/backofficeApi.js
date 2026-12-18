import { createClient } from '@supabase/supabase-js'
import { expect } from '@playwright/test'
import { readLocalStack } from './localStack.js'

const { apiUrl, publishableKey } = readLocalStack()

export function createVisitorClient() {
  return createClient(apiUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function signInThroughApi({ email, password }) {
  const client = createVisitorClient()
  const { error } = await client.auth.signInWithPassword({ email, password })
  expect(error, `${email} could not sign in`).toBeNull()
  return client
}
