import { supabase } from '@/lib/supabase'

async function endSessionOnThisDevice() {
  try {
    await supabase.auth.signOut({ scope: 'local' })
  } catch {
    return
  }
}

async function hasNoStoredSession() {
  try {
    const { data, error } = await supabase.auth.getSession()
    return !error && data.session === null
  } catch {
    return false
  }
}

export async function signOutThisDevice() {
  await endSessionOnThisDevice()

  return (await hasNoStoredSession()) ? 'signed_out' : 'failed'
}
