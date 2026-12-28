import { supabase } from '@/lib/supabase'

export async function fetchOpeningHourRows() {
  const { data, error } = await supabase.rpc('clinic_opening_hours')

  if (error) throw error
  return data
}
