import { isAccessError } from '@/lib/accessErrors'
import { supabase } from '@/lib/supabase'

export async function fetchPatientPage({ searchText, filter, sort, page }) {
  try {
    const { data, error } = await supabase.rpc('list_patients', {
      search_text: searchText || null,
      appointment_filter: filter,
      sort_order: sort,
      page_number: page,
    })

    if (error) {
      return { outcome: isAccessError(error) ? 'access_refused' : 'failed' }
    }

    return {
      outcome: 'patients_listed',
      patients: data.patients,
      total: data.total,
      page: data.page,
      pageSize: data.page_size,
    }
  } catch {
    return { outcome: 'failed' }
  }
}
