import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPatientPage } from '@/lib/patientListRequest'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/supabase', () => ({ supabase: { rpc: vi.fn() } }))

const asked = { searchText: '', filter: 'with_next', sort: 'name', page: 2 }

beforeEach(() => {
  supabase.rpc.mockReset()
})

describe('fetchPatientPage', () => {
  it('asks the database and reads its page', async () => {
    supabase.rpc.mockResolvedValue({
      data: { patients: [{ id: 'a' }], total: 26, page: 2, page_size: 25 },
      error: null,
    })

    await expect(fetchPatientPage(asked)).resolves.toEqual({
      outcome: 'patients_listed',
      patients: [{ id: 'a' }],
      total: 26,
      page: 2,
      pageSize: 25,
    })
    expect(supabase.rpc).toHaveBeenCalledWith('list_patients', {
      search_text: null,
      appointment_filter: 'with_next',
      sort_order: 'name',
      page_number: 2,
    })
  })

  it.each([
    ['42501', 'access_refused'],
    ['XX000', 'failed'],
  ])('reads the error %s as %s', async (code, outcome) => {
    supabase.rpc.mockResolvedValue({ data: null, error: { code } })

    await expect(fetchPatientPage(asked)).resolves.toEqual({ outcome })
  })

  it('reports a lost connection', async () => {
    supabase.rpc.mockRejectedValue(new Error('network'))

    await expect(fetchPatientPage(asked)).resolves.toEqual({
      outcome: 'failed',
    })
  })
})
