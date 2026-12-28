import { supabase } from '@/lib/supabase'

const priceListColumns =
  'id, name, description, duration_minutes, session_count, price_cents'

const bookingChoiceColumns =
  'id, name, description, duration_minutes, price_cents'

const editorColumns =
  'id, name, description, duration_minutes, session_count, price_cents, bookable_online, active'

export async function fetchEveryService() {
  const { data, error } = await supabase
    .from('services')
    .select(editorColumns)
    .order('sort_order')

  if (error) throw error
  return data
}

export async function fetchActiveServices() {
  const { data, error } = await supabase
    .from('services')
    .select(priceListColumns)
    .eq('active', true)
    .order('sort_order')

  if (error) throw error
  return data
}

export async function fetchDeskServices() {
  const { data, error } = await supabase
    .from('services')
    .select('id, name, duration_minutes')
    .eq('active', true)
    .eq('session_count', 1)
    .order('sort_order')

  if (error) throw error
  return data
}

export async function fetchBookableServices() {
  const { data, error } = await supabase
    .from('services')
    .select(bookingChoiceColumns)
    .eq('active', true)
    .eq('bookable_online', true)
    .order('sort_order')

  if (error) throw error
  return data
}
