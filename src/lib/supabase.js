import { createClient } from '@supabase/supabase-js'

function requireVariable(name, value) {
  if (!value) {
    throw new Error(`Missing environment variable ${name}`)
  }
  return value
}

export const supabase = createClient(
  requireVariable('VITE_SUPABASE_URL', import.meta.env.VITE_SUPABASE_URL),
  requireVariable(
    'VITE_SUPABASE_PUBLISHABLE_KEY',
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  ),
)
