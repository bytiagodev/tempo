import { supabase } from '@/lib/supabase'

export async function fetchWorkingHours(physiotherapistId) {
  const { data, error } = await supabase
    .from('working_hours')
    .select('weekday, starts_at, ends_at')
    .eq('physiotherapist_id', physiotherapistId)

  if (error) throw error
  return data
}
