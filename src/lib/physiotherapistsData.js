import { supabase } from '@/lib/supabase'

export async function fetchActivePhysiotherapists() {
  const { data, error } = await supabase
    .from('physiotherapists')
    .select('id, full_name')
    .eq('active', true)
    .order('sort_order')
    .order('id')

  if (error) throw error
  return data
}
