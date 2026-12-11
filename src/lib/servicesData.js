import { supabase } from '@/lib/supabase'

const priceListColumns =
  'id, name, description, duration_minutes, session_count, price_cents'

export async function fetchActiveServices() {
  const { data, error } = await supabase
    .from('services')
    .select(priceListColumns)
    .eq('active', true)
    .order('sort_order')

  if (error) throw error
  return data
}
