import { readEveryRow } from '@/lib/everyRow'
import { supabase } from '@/lib/supabase'

export async function fetchEveryPhysiotherapist() {
  const { data, error } = await supabase
    .from('physiotherapists')
    .select('id, full_name, active')
    .order('sort_order')
    .order('id')

  if (error) throw error
  return data
}

export function fetchTimeOffEndingAfter(now) {
  return readEveryRow(async (firstRow, lastRow) => {
    const { data, count, error } = await supabase
      .from('time_off')
      .select('id, physiotherapist_id, starts_at, ends_at, reason', {
        count: 'exact',
      })
      .gt('ends_at', now.toISOString())
      .order('starts_at')
      .order('id')
      .range(firstRow, lastRow)

    if (error) throw error
    return { rows: data, total: count }
  })
}
