import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchActivePhysiotherapists } from '@/lib/physiotherapistsData'
import { supabase } from '@/lib/supabase'

vi.mock('@/lib/supabase', () => ({ supabase: { from: vi.fn() } }))

function mockQuery(result) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    order: vi.fn(() => query),
    then: (resolve) => resolve(result),
  }
  supabase.from.mockReturnValue(query)
  return query
}

describe('fetchActivePhysiotherapists', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('asks for the names of the active ones only, in display order', async () => {
    const physiotherapists = [{ id: 'joana', full_name: 'Joana Sarmento' }]
    const query = mockQuery({ data: physiotherapists, error: null })

    await expect(fetchActivePhysiotherapists()).resolves.toBe(physiotherapists)
    expect(supabase.from).toHaveBeenCalledWith('physiotherapists')
    expect(query.select).toHaveBeenCalledWith('id, full_name')
    expect(query.eq).toHaveBeenCalledWith('active', true)
    expect(query.order.mock.calls).toEqual([['sort_order'], ['id']])
  })

  it('throws the Supabase error', async () => {
    const error = new Error('relation does not exist')
    mockQuery({ data: null, error })

    await expect(fetchActivePhysiotherapists()).rejects.toBe(error)
  })
})
