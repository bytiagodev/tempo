import { supabase } from '@/lib/supabase'

export async function signInWithPassword({ email, password }) {
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (!error) return 'signed_in'

    return error.code === 'invalid_credentials' ? 'wrong_details' : 'failed'
  } catch {
    return 'failed'
  }
}
